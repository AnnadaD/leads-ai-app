import type { Express } from "express";
import { createServer, type Server } from "http";
import { storage } from "./storage";
import { setupAuth, isAuthenticated } from "./replitAuth";
import {
  insertCustomerSchema,
  insertThreadSchema,
  insertMessageSchema,
  insertQuickReplySchema,
  insertInventoryItemSchema,
  insertCampaignSchema,
  insertWhatsappConfigSchema,
  whatsappConfigs,
  type WhatsappClientConfig,
} from "@shared/schema";
import { z } from "zod";

// Validation schemas for API endpoints
const searchMessageSchema = z.object({
  q: z.string().min(2, "Search query must be at least 2 characters"),
  limit: z.coerce.number().int().positive().max(100).optional().default(50),
});

const analyzeMessageRequestSchema = z.object({
  text: z.string().min(1, "Message text is required"),
  language: z.enum(["en", "hi", "hi-hi"]).optional().default("en"),
});

const suggestRepliesRequestSchema = z.object({
  messageText: z.string().min(1, "Message text is required"),
  context: z
    .object({
      customerName: z.string().optional(),
      channel: z.string().optional(),
      priority: z.string().optional(),
      previousMessages: z.array(z.string()).optional(),
    })
    .optional(),
});

const summarizeThreadRequestSchema = z.object({
  threadId: z.string().uuid("Invalid thread ID format"),
});

import {
  analyzeMessage,
  generateReplyForIndianSMB,
  summarizeThread,
} from "./gemini";
import { db } from "./db";
import { eq, and } from "drizzle-orm";
import { WhatsAppSender } from "./whatsapp-sender";
import { gmailClient } from "./gmail-api";
import { gmailSyncService } from "./gmail-sync";

export async function registerRoutes(app: Express): Promise<Server> {
  // Auth middleware
  await setupAuth(app);

  // Auth routes
  app.get("/api/auth/user", isAuthenticated, async (req: any, res) => {
    try {
      const userId = req.user.claims.sub;
      const user = await storage.getUser(userId);
      
      // CRITICAL SECURITY: Never expose sensitive Gmail tokens to frontend
      const safeUser = {
        id: user?.id,
        email: user?.email,
        name: user?.name,
        createdAt: user?.createdAt,
        updatedAt: user?.updatedAt,
        // Intentionally exclude: gmailAccessToken, gmailRefreshToken, gmailTokenExpiry, gmailHistoryId
      };
      
      res.json(safeUser);
    } catch (error) {
      console.error("Error fetching user:", error);
      res.status(500).json({ message: "Failed to fetch user" });
    }
  });

  // Gmail OAuth routes
  app.get("/api/auth/gmail", isAuthenticated, async (req: any, res) => {
    try {
      const userId = req.user.claims.sub;
      
      // Generate CSRF state token
      const state = `${userId}-${Date.now()}-${Math.random().toString(36).substring(2)}`;
      
      // Store state in session for verification (temporary storage)
      req.session.gmailOAuthState = state;
      
      const authUrl = gmailClient.getAuthUrl(state);
      res.json({ authUrl });
    } catch (error) {
      console.error("Error generating Gmail auth URL:", error);
      res.status(500).json({ message: "Failed to generate Gmail authorization URL" });
    }
  });

  app.get("/api/auth/gmail/callback", isAuthenticated, async (req: any, res) => {
    try {
      const { code, state } = req.query;
      const userId = req.user.claims.sub;
      
      if (!code) {
        return res.status(400).json({ message: "Authorization code is required" });
      }

      // CSRF Protection: Verify state parameter
      if (!state || state !== req.session.gmailOAuthState) {
        console.error('OAuth state mismatch:', { received: state, expected: req.session.gmailOAuthState });
        return res.status(400).json({ message: "Invalid OAuth state - possible CSRF attack" });
      }

      // Clear the state from session after verification
      delete req.session.gmailOAuthState;

      // Exchange code for tokens
      const tokens = await gmailClient.getTokens(code as string);
      
      if (!tokens.access_token || !tokens.refresh_token) {
        return res.status(400).json({ message: "Failed to obtain valid tokens" });
      }

      // Set credentials to get user info
      gmailClient.setCredentials(tokens);
      const profile = await gmailClient.getProfile();

      // Store tokens in database
      await storage.updateUserGmailTokens(userId, {
        gmailAccessToken: tokens.access_token,
        gmailRefreshToken: tokens.refresh_token,
        gmailTokenExpiry: tokens.expiry_date ? new Date(tokens.expiry_date) : new Date(Date.now() + 3600000),
        gmailConnected: true,
        gmailEmail: profile.emailAddress,
        gmailHistoryId: profile.historyId,
      });

      res.json({ 
        success: true, 
        message: "Gmail account connected successfully",
        email: profile.emailAddress 
      });
    } catch (error) {
      console.error("Error processing Gmail OAuth callback:", error);
      res.status(500).json({ message: "Failed to connect Gmail account" });
    }
  });

  app.get("/api/gmail/config", isAuthenticated, async (req: any, res) => {
    try {
      const userId = req.user.claims.sub;
      const config = await storage.getUserGmailConfig(userId);
      
      // Return only non-sensitive information
      res.json({
        isConnected: config.isConnected,
        gmailEmail: config.gmailEmail,
        lastSyncAt: new Date().toISOString() // Placeholder for now
      });
    } catch (error) {
      console.error("Error fetching Gmail config:", error);
      res.status(500).json({ message: "Failed to fetch Gmail configuration" });
    }
  });

  app.post("/api/gmail/disconnect", isAuthenticated, async (req: any, res) => {
    try {
      const userId = req.user.claims.sub;
      
      // Clear Gmail tokens
      await storage.updateUserGmailTokens(userId, {
        gmailAccessToken: "",
        gmailRefreshToken: "",
        gmailTokenExpiry: new Date(),
        gmailConnected: false,
        gmailEmail: "",
        gmailHistoryId: "",
      });

      res.json({ success: true, message: "Gmail account disconnected successfully" });
    } catch (error) {
      console.error("Error disconnecting Gmail:", error);
      res.status(500).json({ message: "Failed to disconnect Gmail account" });
    }
  });

  // Gmail sync routes
  app.post("/api/gmail/sync", isAuthenticated, async (req: any, res) => {
    try {
      const userId = req.user.claims.sub;
      const { maxResults = 50, syncAll = false } = req.body;
      
      const result = await gmailSyncService.syncUserEmails(userId, {
        maxResults,
        syncAll,
      });

      res.json({
        success: true,
        message: `Synced ${result.synced} email threads`,
        synced: result.synced,
        errors: result.errors,
      });
    } catch (error) {
      console.error("Error syncing Gmail:", error);
      res.status(500).json({ 
        message: error.message || "Failed to sync Gmail emails",
        success: false 
      });
    }
  });

  // Send email through Gmail
  app.post("/api/gmail/send", isAuthenticated, async (req: any, res) => {
    try {
      const userId = req.user.claims.sub;
      const { 
        to, 
        cc, 
        bcc, 
        subject, 
        textContent, 
        htmlContent, 
        threadId, 
        gmailThreadId 
      } = req.body;

      // Validate required fields
      if (!to || !Array.isArray(to) || to.length === 0) {
        return res.status(400).json({ message: "Recipients (to) are required" });
      }
      
      if (!subject && !threadId) {
        return res.status(400).json({ message: "Subject is required for new emails" });
      }

      if (!textContent && !htmlContent) {
        return res.status(400).json({ message: "Email content is required" });
      }

      // Send email through Gmail API
      const sentMessage = await gmailSyncService.sendEmail(userId, {
        to,
        cc,
        bcc,
        subject,
        textContent,
        htmlContent,
        threadId,
        gmailThreadId,
      });

      // Create a record in the CRM for the sent message
      if (threadId) {
        // Get thread info to determine customer
        const thread = await storage.getThread(userId, threadId);
        if (thread) {
          const messageData = {
            threadId,
            customerId: thread.customerId,
            channel: 'email' as const,
            from: 'business' as const,
            text: textContent || htmlContent || '',
            htmlContent: htmlContent || undefined,
            gmailMessageId: sentMessage.id,
            emailTo: to,
            emailCc: cc,
            emailBcc: bcc,
            timestamp: new Date(),
            metadata: {
              sentViaGmail: true,
            },
          };

          await storage.createMessage(userId, messageData);
        }
      }

      res.json({
        success: true,
        message: "Email sent successfully",
        messageId: sentMessage.id,
      });
    } catch (error) {
      console.error("Error sending email:", error);
      res.status(500).json({ 
        message: error.message || "Failed to send email",
        success: false 
      });
    }
  });

  // Customer routes
  app.get("/api/customers", isAuthenticated, async (req, res) => {
    try {
      const customers = await storage.getCustomers();
      res.json(customers);
    } catch (error) {
      console.error("Error fetching customers:", error);
      res.status(500).json({ message: "Failed to fetch customers" });
    }
  });

  app.get("/api/customers/:id", isAuthenticated, async (req, res) => {
    try {
      const customer = await storage.getCustomer(req.params.id);
      if (!customer) {
        return res.status(404).json({ message: "Customer not found" });
      }
      res.json(customer);
    } catch (error) {
      console.error("Error fetching customer:", error);
      res.status(500).json({ message: "Failed to fetch customer" });
    }
  });

  app.post("/api/customers", isAuthenticated, async (req, res) => {
    try {
      const customerData = insertCustomerSchema.parse(req.body);
      const customer = await storage.createCustomer(customerData);
      res.status(201).json(customer);
    } catch (error) {
      console.error("Error creating customer:", error);
      res.status(400).json({ message: "Invalid customer data" });
    }
  });

  // Thread routes
  app.get("/api/threads", isAuthenticated, async (req: any, res) => {
    try {
      const userId = req.user.claims.sub; // CRITICAL: Extract user ID
      const filters = {
        status: req.query.status as string,
        priority: req.query.priority as string,
        channel: req.query.channel as string,
        assignedTo: req.query.assignedTo as string,
        language: req.query.language as string,
        search: req.query.search as string,
        sortBy: req.query.sortBy as string, // New: 'priority_score', 'updated', 'created'
        sortOrder: req.query.sortOrder as string, // New: 'asc', 'desc'
        limit: req.query.limit
          ? parseInt(req.query.limit as string)
          : undefined,
        offset: req.query.offset
          ? parseInt(req.query.offset as string)
          : undefined,
      };

      const threads = await storage.getThreads(userId, filters);
      res.json(threads);
    } catch (error) {
      console.error("Error fetching threads:", error);
      res.status(500).json({ message: "Failed to fetch threads" });
    }
  });

  app.get("/api/threads/:id", isAuthenticated, async (req: any, res) => {
    try {
      const userId = req.user.claims.sub; // CRITICAL: Extract user ID
      const thread = await storage.getThread(userId, req.params.id);
      if (!thread) {
        return res.status(404).json({ message: "Thread not found" });
      }
      res.json(thread);
    } catch (error) {
      console.error("Error fetching thread:", error);
      res.status(500).json({ message: "Failed to fetch thread" });
    }
  });

  app.post("/api/threads", isAuthenticated, async (req: any, res) => {
    try {
      const userId = req.user.claims.sub; // CRITICAL: Extract user ID
      const threadData = insertThreadSchema.parse(req.body);
      const thread = await storage.createThread(userId, threadData);
      res.status(201).json(thread);
    } catch (error) {
      console.error("Error creating thread:", error);
      res.status(400).json({ message: "Invalid thread data" });
    }
  });

  app.patch("/api/threads/:id", isAuthenticated, async (req: any, res) => {
    try {
      const userId = req.user.claims.sub; // CRITICAL: Extract user ID
      const thread = await storage.updateThread(
        userId,
        req.params.id,
        req.body,
      );
      res.json(thread);
    } catch (error) {
      console.error("Error updating thread:", error);
      res.status(500).json({ message: "Failed to update thread" });
    }
  });

  // Message routes
  app.get(
    "/api/threads/:threadId/messages",
    isAuthenticated,
    async (req: any, res) => {
      try {
        const userId = req.user.claims.sub; // CRITICAL: Extract user ID
        const messages = await storage.getMessagesByThread(
          userId,
          req.params.threadId,
        );
        res.json(messages);
      } catch (error) {
        console.error("Error fetching messages:", error);
        res.status(500).json({ message: "Failed to fetch messages" });
      }
    },
  );

  app.post("/api/messages", isAuthenticated, async (req: any, res) => {
    try {
      const userId = req.user.claims.sub; // CRITICAL: Extract user ID
      const messageData = insertMessageSchema.parse(req.body);
      console.log("\n=== MESSAGE CREATION DEBUG ===");
      console.log("User ID:", userId);
      console.log("Message data:", JSON.stringify(messageData, null, 2));
      console.log("From:", messageData.from);
      console.log("Channel:", messageData.channel);
      console.log("Customer ID:", messageData.customerId);

      // Add userId to messageData for storage
      const messageWithUserId = { ...messageData, userId };
      const message = await storage.createMessage(userId, messageWithUserId);

      // If this is a business message to a WhatsApp thread, send it via WhatsApp API
      if (
        messageData.from === "business" &&
        messageData.channel === "whatsapp" &&
        messageData.customerId
      ) {
        console.log(
          "✅ CONDITIONS MET - Sending business reply via WhatsApp API...",
        );
        try {
          const whatsappResult = await WhatsAppSender.sendMessageToCustomer(
            messageData.customerId,
            messageData.text || "",
            userId,
          );

          if (whatsappResult) {
            console.log("✅ WhatsApp message sent successfully to customer");
          } else {
            console.log(
              "❌ Failed to send WhatsApp message, but message saved to CRM",
            );
          }
        } catch (whatsappError) {
          console.error("❌ WhatsApp sending error:", whatsappError);
        }
      } else {
        console.log("❌ CONDITIONS NOT MET for WhatsApp sending:");
        console.log("  - Is business?", messageData.from === "business");
        console.log("  - Is WhatsApp?", messageData.channel === "whatsapp");
        console.log("  - Has customer?", !!messageData.customerId);
      }

      res.status(201).json(message);
    } catch (error) {
      console.error("Error creating message:", error);
      res.status(400).json({ message: "Invalid message data" });
    }
  });

  // Message search route
  app.get("/api/messages/search", isAuthenticated, async (req: any, res) => {
    try {
      const userId = req.user.claims.sub; // CRITICAL: Extract user ID
      const { q: query, limit } = searchMessageSchema.parse(req.query);

      const results = await storage.searchMessages(userId, query.trim(), limit);
      res.json(results);
    } catch (error) {
      if (error instanceof z.ZodError) {
        return res.status(400).json({
          message: "Invalid search parameters",
          errors: error.errors,
        });
      }
      console.error("Error searching messages:", error);
      res.status(500).json({ message: "Failed to search messages" });
    }
  });

  // AI Triage routes
  app.get(
    "/api/threads/:threadId/ai-triage",
    isAuthenticated,
    async (req: any, res) => {
      try {
        const userId = req.user.claims.sub; // CRITICAL: Extract user ID
        const triage = await storage.getAITriageByThread(
          userId,
          req.params.threadId,
        );
        res.json(triage);
      } catch (error) {
        console.error("Error fetching AI triage:", error);
        res.status(500).json({ message: "Failed to fetch AI triage" });
      }
    },
  );

  // Quick Reply routes
  app.get("/api/quick-replies", isAuthenticated, async (req, res) => {
    try {
      const language = req.query.language as string;
      const replies = await storage.getQuickReplies(language);
      res.json(replies);
    } catch (error) {
      console.error("Error fetching quick replies:", error);
      res.status(500).json({ message: "Failed to fetch quick replies" });
    }
  });

  app.post("/api/quick-replies", isAuthenticated, async (req, res) => {
    try {
      const replyData = insertQuickReplySchema.parse(req.body);
      const reply = await storage.createQuickReply(replyData);
      res.status(201).json(reply);
    } catch (error) {
      console.error("Error creating quick reply:", error);
      res.status(400).json({ message: "Invalid quick reply data" });
    }
  });

  // Inventory routes
  app.get("/api/inventory", isAuthenticated, async (req, res) => {
    try {
      const items = await storage.getInventoryItems();
      res.json(items);
    } catch (error) {
      console.error("Error fetching inventory:", error);
      res.status(500).json({ message: "Failed to fetch inventory" });
    }
  });

  app.post("/api/inventory", isAuthenticated, async (req, res) => {
    try {
      const itemData = insertInventoryItemSchema.parse(req.body);
      const item = await storage.createInventoryItem(itemData);
      res.status(201).json(item);
    } catch (error) {
      console.error("Error creating inventory item:", error);
      res.status(400).json({ message: "Invalid inventory item data" });
    }
  });

  // Campaign routes
  app.get("/api/campaigns", isAuthenticated, async (req, res) => {
    try {
      const campaigns = await storage.getCampaigns();
      res.json(campaigns);
    } catch (error) {
      console.error("Error fetching campaigns:", error);
      res.status(500).json({ message: "Failed to fetch campaigns" });
    }
  });

  app.post("/api/campaigns", isAuthenticated, async (req, res) => {
    try {
      const campaignData = insertCampaignSchema.parse(req.body);
      const campaign = await storage.createCampaign(campaignData);
      res.status(201).json(campaign);
    } catch (error) {
      console.error("Error creating campaign:", error);
      res.status(400).json({ message: "Invalid campaign data" });
    }
  });

  // Analytics routes
  app.get("/api/analytics", isAuthenticated, async (req: any, res) => {
    try {
      const userId = req.user.claims.sub; // CRITICAL: Extract user ID
      const analytics = await storage.getAnalytics(userId);
      res.json(analytics);
    } catch (error) {
      console.error("Error fetching analytics:", error);
      res.status(500).json({ message: "Failed to fetch analytics" });
    }
  });

  // AI endpoints with Gemini
  app.post("/api/ai/analyze-message", isAuthenticated, async (req, res) => {
    try {
      const { text, language } = analyzeMessageRequestSchema.parse(req.body);
      const analysis = await analyzeMessage(text, language);
      res.json(analysis);
    } catch (error) {
      if (error instanceof z.ZodError) {
        return res.status(400).json({
          message: "Invalid request data",
          errors: error.errors,
        });
      }
      console.error("Error analyzing message:", error);
      res.status(500).json({ message: "Failed to analyze message" });
    }
  });

  app.post("/api/ai/suggest-replies", isAuthenticated, async (req, res) => {
    try {
      const { messageText, context } = suggestRepliesRequestSchema.parse(
        req.body,
      );
      // Convert context object to string for the AI function
      const contextString = context ? JSON.stringify(context) : "";
      const suggestions = await generateReplyForIndianSMB(
        messageText,
        contextString,
      );
      const formattedSuggestions = suggestions.map((text, index) => ({
        type:
          index === 0 ? "quick" : index === 1 ? "empathetic" : "informative",
        text,
        confidence: 0.9 - index * 0.05,
      }));
      res.json(formattedSuggestions);
    } catch (error) {
      if (error instanceof z.ZodError) {
        return res.status(400).json({
          message: "Invalid request data",
          errors: error.errors,
        });
      }
      console.error("Error generating suggestions:", error);
      res.status(500).json({ message: "Failed to generate suggestions" });
    }
  });

  app.post(
    "/api/ai/summarize-thread",
    isAuthenticated,
    async (req: any, res) => {
      try {
        const { threadId } = summarizeThreadRequestSchema.parse(req.body);

        const userId = (req.user as any)?.claims?.sub; // CRITICAL: Extract user ID
        if (!userId) {
          return res
            .status(401)
            .json({ message: "User not authenticated properly" });
        }

        // Get thread messages to summarize (with user isolation)
        const messages = await storage.getMessagesByThread(userId, threadId);
        const thread = await storage.getThread(userId, threadId);

        if (!thread) {
          return res.status(404).json({ message: "Thread not found" });
        }

        if (messages.length === 0) {
          return res.json({
            summary: "No messages in this thread yet.",
            keyPoints: [],
            nextAction: "Wait for customer response",
            sentiment: "neutral",
          });
        }

        // Check for cached AI summary first (optimize for 1000s of users)
        let existingSummary = await storage.getAISummaryByThread(
          userId,
          threadId,
        );

        // Calculate current thread state for cache validation
        const currentMessageCount = messages.length;
        const lastMsg = messages.at(-1);
        const currentLastMessageAt = (lastMsg?.timestamp ||
          lastMsg?.createdAt ||
          thread.lastUpdated) as Date;

        // Determine if we need to regenerate (proper cache validation)
        const existingLast = existingSummary?.lastMessageAt
          ? new Date(existingSummary.lastMessageAt)
          : null;
        const shouldRegenerate =
          !existingSummary ||
          existingSummary.messageCount !== currentMessageCount ||
          (existingLast ? existingLast < currentLastMessageAt : true);

        let summary;
        if (shouldRegenerate) {
          // Generate new summary using real Gemini LLM
          console.log(
            `Generating fresh AI summary for thread ${threadId} (${messages.length} messages)`,
          );
          const llmSummary = await summarizeThread(messages, thread);

          // Cache the summary in database to minimize future LLM calls
          const summaryData = {
            threadId,
            userId,
            summary: llmSummary.summary,
            keyPoints: llmSummary.keyPoints,
            nextAction: llmSummary.nextAction,
            sentiment: llmSummary.sentiment,
            messageCount: currentMessageCount,
            lastMessageAt: currentLastMessageAt,
          };

          await storage.createOrUpdateAISummary(userId, summaryData);

          summary = {
            summary: llmSummary.summary,
            keyPoints: llmSummary.keyPoints,
            nextAction: llmSummary.nextAction,
            sentiment: llmSummary.sentiment,
            riskLevel: llmSummary.riskLevel,
            customerSatisfaction: llmSummary.customerSatisfaction,
          };
        } else {
          // Use cached summary (performance optimization)
          console.log(`Using cached AI summary for thread ${threadId}`);
          summary = {
            summary: existingSummary.summary,
            keyPoints: existingSummary.keyPoints || [],
            nextAction: existingSummary.nextAction || "Continue conversation",
            sentiment: existingSummary.sentiment || "neutral",
          };
        }

        res.json(summary);
      } catch (error) {
        if (error instanceof z.ZodError) {
          return res.status(400).json({
            message: "Invalid request data",
            errors: error.errors,
          });
        }
        console.error("Error summarizing thread:", error);
        res.status(500).json({ message: "Failed to summarize thread" });
      }
    },
  );

  // WhatsApp Business API Webhooks (must be accessible without authentication)
  const VERIFY_TOKEN =
    process.env.WHATSAPP_VERIFY_TOKEN || "default-verify-token";

  // WhatsApp webhook verification (GET)
  app.get("/api/webhooks/whatsapp", async (req, res) => {
    const mode = req.query["hub.mode"];
    const token = req.query["hub.verify_token"];
    const challenge = req.query["hub.challenge"];

    console.log("WhatsApp webhook verification:", { mode, token, challenge });

    if (mode === "subscribe") {
      try {
        // Check if token matches any active WhatsApp configuration
        const configs = await db
          .select()
          .from(whatsappConfigs)
          .where(eq(whatsappConfigs.isActive, true));

        console.log("Found active configs:", configs.length);
        console.log("Looking for token:", token);
        configs.forEach((config) => {
          console.log(
            "Config token:",
            config.verifyToken,
            "User:",
            config.userId,
          );
        });

        const matchingConfig = configs.find(
          (config: any) => config.verifyToken === token,
        );

        if (matchingConfig) {
          console.log(
            "WhatsApp webhook verified successfully for user:",
            matchingConfig.userId,
          );
          res.status(200).send(challenge);
          return;
        }

        // Fallback to environment variable for legacy support
        if (token === VERIFY_TOKEN) {
          console.log("WhatsApp webhook verified with fallback token");
          res.status(200).send(challenge);
          return;
        }

        console.log(
          "WhatsApp webhook verification failed - no matching token found",
        );
        res.sendStatus(403);
      } catch (error) {
        console.error("Error during webhook verification:", error);
        res.sendStatus(500);
      }
    } else {
      console.log("WhatsApp webhook verification failed - invalid mode");
      res.sendStatus(403);
    }
  });

  // WhatsApp webhook events (POST)
  app.post("/api/webhooks/whatsapp", async (req, res) => {
    try {
      const body = req.body;
      console.log("\n=== WHATSAPP WEBHOOK RECEIVED ===");
      console.log("Timestamp:", new Date().toISOString());
      console.log("Headers:", req.headers);
      console.log("Body:", JSON.stringify(body, null, 2));
      console.log("Body object type:", body.object);
      console.log("Entry exists:", !!body.entry);

      if (body.object === "whatsapp_business_account") {
        const entry = body.entry?.[0];
        const changes = entry?.changes?.[0];
        const value = changes?.value;

        console.log("Value object:", value);
        console.log(
          "Messages found:",
          !!value?.messages,
          "Count:",
          value?.messages?.length || 0,
        );

        if (value?.messages) {
          for (const message of value.messages) {
            try {
              const phoneNumberId = value.metadata.phone_number_id;
              const fromNumber = message.from;
              const messageText = message.text?.body || "";
              const messageId = message.id;
              const timestamp = new Date(parseInt(message.timestamp) * 1000);

              // CRITICAL: Find which user owns this phone number ID
              const [whatsappConfig] = await db
                .select()
                .from(whatsappConfigs)
                .where(
                  and(
                    eq(whatsappConfigs.phoneNumberId, phoneNumberId),
                    eq(whatsappConfigs.isActive, true),
                  ),
                )
                .limit(1);

              if (!whatsappConfig) {
                console.error(
                  "No active WhatsApp config found for phone number ID:",
                  phoneNumberId,
                );
                continue; // Skip this message if we can't find the user
              }

              const userId = whatsappConfig.userId;
              console.log("Processing WhatsApp message for user:", userId);

              // Find or create customer
              let customer = await storage.getCustomerByPhone(fromNumber);
              if (!customer) {
                const contactInfo = value.contacts?.[0];
                customer = await storage.createCustomer({
                  name:
                    contactInfo?.profile?.name || `WhatsApp User ${fromNumber}`,
                  phone: fromNumber,
                  locale: "en",
                });
              }

              // Find or create thread (with user isolation)
              let thread = await storage.getThreadByCustomerAndChannel(
                userId,
                customer.id,
                "whatsapp",
              );
              if (!thread) {
                thread = await storage.createThread(userId, {
                  userId: userId,
                  customerId: customer.id,
                  channel: "whatsapp",
                  subject: "WhatsApp conversation",
                  status: "open",
                  priority: "p2",
                });
              }

              // Create message (with user isolation)
              const newMessage = await storage.createMessage(userId, {
                userId: userId,
                threadId: thread.id,
                channel: "whatsapp",
                from: "customer",
                customerId: customer.id,
                text: messageText,
                metadata: {
                  whatsappId: messageId,
                  phoneNumberId: phoneNumberId,
                  timestamp: message.timestamp,
                },
                language: "en",
              });

              // AI analysis (with user isolation)
              if (messageText) {
                try {
                  const analysis = await analyzeMessage(messageText);
                  await storage.createAITriage(userId, {
                    threadId: thread.id,
                    intent: analysis.intent as any,
                    sentiment: analysis.sentiment as any,
                    priorityScore: analysis.priorityScore,
                    autoTags: analysis.autoTags,
                    keyEntities: analysis.keyEntities,
                  });

                  // Update thread with AI tags and priority (with user isolation)
                  await storage.updateThread(userId, thread.id, {
                    tags: [...(thread.tags || []), ...analysis.autoTags],
                    priority:
                      analysis.priorityScore > 80
                        ? "p0"
                        : analysis.priorityScore > 60
                          ? "p1"
                          : "p2",
                  });
                } catch (aiError) {
                  console.error("AI analysis failed:", aiError);
                }
              }

              console.log("WhatsApp message processed:", {
                messageId,
                customerId: customer.id,
                threadId: thread.id,
                text: messageText,
              });
            } catch (messageError) {
              console.error("Error processing WhatsApp message:", messageError);
            }
          }
        }
      }

      res.sendStatus(200);
    } catch (error) {
      console.error("WhatsApp webhook error:", error);
      res.sendStatus(500);
    }
  });

  // WhatsApp configuration routes
  app.get("/api/whatsapp/config", isAuthenticated, async (req: any, res) => {
    try {
      const userId = req.user.claims.sub;
      const config = await storage.getWhatsAppConfig(userId);

      if (!config) {
        // Return default disconnected state when no config exists
        const safeResponse: WhatsappClientConfig = {
          id: "",
          isConnected: false,
          isActive: false,
        };
        return res.json(safeResponse);
      }

      // Filter sensitive fields - only return safe client data
      const safeResponse: WhatsappClientConfig = {
        id: config.id,
        isConnected: Boolean(
          config.accessToken && config.phoneNumberId && config.isActive,
        ),
        displayPhoneNumber: config.displayPhoneNumber || undefined,
        isActive: Boolean(config.isActive),
      };

      res.json(safeResponse);
    } catch (error) {
      console.error("Error fetching WhatsApp config:", error);
      res
        .status(500)
        .json({ message: "Failed to fetch WhatsApp configuration" });
    }
  });

  app.post("/api/whatsapp/config", isAuthenticated, async (req: any, res) => {
    try {
      const userId = req.user.claims.sub;
      const configData = insertWhatsappConfigSchema.parse({
        ...req.body,
        userId,
      });
      const config = await storage.createWhatsAppConfig(configData);

      // SECURITY: Never return sensitive credentials in response
      // Return safe client config only (same filtering as GET endpoint)
      const safeResponse: WhatsappClientConfig = {
        id: config.id,
        isConnected: Boolean(
          config.accessToken && config.phoneNumberId && config.isActive,
        ),
        displayPhoneNumber: config.displayPhoneNumber || undefined,
        isActive: Boolean(config.isActive),
      };

      res.status(201).json(safeResponse);
    } catch (error) {
      console.error("Error creating WhatsApp config:", error);
      res.status(400).json({ message: "Invalid WhatsApp configuration data" });
    }
  });

  const httpServer = createServer(app);
  return httpServer;
}
