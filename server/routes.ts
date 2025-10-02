import type { Express } from "express";
import { createServer, type Server } from "http";
import { setupAuth, isAuthenticated } from "./replitAuth";
import { GmailClient } from "./gmail-api";
import { GmailSyncService } from "./gmail-sync";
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
import User from './models/User'; // Import the new User model
import Customer from './models/Customer'; // Import the new Customer model
import Thread from './models/Thread'; // Import the new Thread model
import Message from './models/Message'; // Import the new Message model
import QuickReply from './models/QuickReply'; // Import the new QuickReply model
import InventoryItem from './models/InventoryItem'; // Import the new InventoryItem model
import Campaign from './models/Campaign'; // Import the new Campaign model
import AITriage from './models/AITriage'; // Import the new AITriage model
import WhatsappConfig from './models/WhatsappConfig'; // Import the new WhatsappConfig model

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

import { analyzeMessage, generateReplyForIndianSMB } from "./gemini";
import { WhatsAppSender } from "./whatsapp-sender";
import { gmailClient } from "./gmail-api";
import multer from "multer";
import path from "path";
import fs from "fs";

export async function registerRoutes(app: Express): Promise<Server> {
  // --- MIGRATION IN PROGRESS --- 
  // All routes are temporarily disabled and will be re-enabled one by one.

  const server = createServer(app);

  /*

  // Auth middleware
  await setupAuth(app);

  // Auth routes
  app.get("/api/auth/user", isAuthenticated, async (req: any, res) => {
    try {
      const userId = req.user.claims.sub;
      const user = await storage.getUser(userId);
      res.json(user);
    } catch (error) {
      console.error("Error fetching user:", error);
      res.status(500).json({ message: "Failed to fetch user" });
    }
  });

  // Gmail send endpoint (supports Option A attachments stored on server)
  app.post("/api/gmail/send", isAuthenticated, async (req: any, res) => {
    try {
      const {
        to,
        cc,
        bcc,
        subject,
        textContent,
        htmlContent,
        threadId,
        gmailThreadId,
        attachments,
      } = req.body || {};

      if (!to || (!textContent && !htmlContent)) {
        return res.status(400).json({ message: "Missing required fields" });
      }

      // Build attachments from uploaded files
      let gmailAttachments:
        | Array<{ filename: string; content: Buffer; contentType: string }>
        | undefined;
      if (Array.isArray(attachments) && attachments.length > 0) {
        gmailAttachments = [];
        for (const att of attachments) {
          if (!att.filename) continue;
          const absPath = path.join(uploadsDir, att.filename);
          if (fs.existsSync(absPath)) {
            const content = fs.readFileSync(absPath);
            gmailAttachments.push({
              filename: att.name || att.filename,
              content,
              contentType: att.type || "application/octet-stream",
            });
          }
        }
      }

      // Send via Gmail API
      const result = await gmailClient.sendEmail({
        to,
        cc,
        bcc,
        subject,
        textContent,
        htmlContent,
        threadId: gmailThreadId,
        attachments: gmailAttachments,
      });

      // TODO: Create a CRM message with references to uploaded attachment URLs for chat timeline display
      // This would use storage.createMessage with media metadata if desired.

      return res.json({ ok: true, result });
    } catch (error) {
      console.error("Error sending Gmail:", error);
      return res.status(500).json({ message: "Failed to send email" });
    }
  });

  // File uploads (Option A)
  // Ensure uploads directory exists
  const uploadsDir = path.resolve(process.cwd(), "uploads");
  if (!fs.existsSync(uploadsDir)) {
    fs.mkdirSync(uploadsDir, { recursive: true });
  }

  const storageEngine = multer.diskStorage({
    destination: (_req: any, _file: any, cb: any) => cb(null, uploadsDir),
    filename: (_req: any, file: any, cb: any) => {
      const ext = path.extname(file.originalname);
      const base = path
        .basename(file.originalname, ext)
        .replace(/[^a-zA-Z0-9-_\.]/g, "_");
      const unique = `${Date.now()}-${Math.round(Math.random() * 1e9)}`;
      cb(null, `${base}-${unique}${ext}`);
    },
  });

  const upload = multer({
    storage: storageEngine,
    limits: { fileSize: 25 * 1024 * 1024 },
  }); // 25MB per file

  app.post(
    "/api/files/upload",
    isAuthenticated,
    upload.array("files", 10),
    async (req: any, res) => {
      try {
        const files = (req.files as any[]) || [];
        const fileInfos = files.map((f) => ({
          name: f.originalname,
          size: f.size,
          type: f.mimetype,
          filename: f.filename,
          url: `/uploads/${encodeURIComponent(f.filename)}`,
        }));
        res.json({ files: fileInfos });
      } catch (error) {
        console.error("Upload error:", error);
        res.status(500).json({ message: "File upload failed" });
      }
    },
  );

  // Gmail OAuth routes
  app.get("/api/auth/gmail", isAuthenticated, async (req: any, res) => {
    try {
      const userId = req.user.claims.sub;
      // Generate a state parameter for CSRF protection
      const state = Buffer.from(
        JSON.stringify({ userId, timestamp: Date.now() }),
      ).toString("base64");

      // Store state in session for verification
      (req.session as any).gmailOAuthState = state;

      const authUrl = gmailClient.getAuthUrl(state);
      res.json({ authUrl });
    } catch (error) {
      console.error("Error generating Gmail auth URL:", error);
      res.status(500).json({ message: "Failed to generate Gmail auth URL" });
    }
  });

  app.get("/api/auth/gmail/callback", async (req, res) => {
    try {
      const { code, state, error } = req.query;

      if (error) {
        console.error("Gmail OAuth error:", error);
        return res.redirect(
          `/?error=gmail_auth_failed&details=${encodeURIComponent(error as string)}`,
        );
      }

      if (!code || !state) {
        return res.redirect(
          "/?error=gmail_auth_failed&details=missing_parameters",
        );
      }

      // Verify state parameter for CSRF protection
      if ((req.session as any).gmailOAuthState !== state) {
        console.error("Gmail OAuth state mismatch");
        return res.redirect("/?error=gmail_auth_failed&details=state_mismatch");
      }

      // Clear the state from session
      delete (req.session as any).gmailOAuthState;

      // Decode state to get user ID
      let stateData;
      try {
        stateData = JSON.parse(
          Buffer.from(state as string, "base64").toString(),
        );
      } catch (e) {
        console.error("Error decoding state:", e);
        return res.redirect("/?error=gmail_auth_failed&details=invalid_state");
      }

      const userId = stateData.userId;

      // Exchange code for tokens
      const tokens = await gmailClient.getTokens(code as string);

      // Get user email from tokens
      // Set the tokens on the main client to authenticate it
      gmailClient.setCredentials({
        access_token: tokens.access_token,
        refresh_token: tokens.refresh_token,
        expiry_date: tokens.expiry_date,
      });

      // Now use the authenticated main client to get the profile
      const userInfo = await gmailClient.getProfile();

      // Store tokens in database
      await storage.updateUserGmailTokens(userId, {
        gmailConnected: true,
        gmailAccessToken: tokens.access_token,
        gmailRefreshToken: tokens.refresh_token,
        gmailTokenExpiry: tokens.expiry_date
          ? new Date(tokens.expiry_date)
          : new Date(),
        gmailEmail: userInfo.emailAddress,
      });

      console.log(`Gmail connected successfully for user ${userId}`);
      res.redirect("/?gmail_connected=true");
    } catch (error) {
      console.error("Gmail OAuth callback error:", error);
      const message = error instanceof Error ? error.message : String(error);
      res.redirect(
        `/?error=gmail_auth_failed&details=${encodeURIComponent(message)}`,
      );
    }
  });

  app.delete("/api/auth/gmail", isAuthenticated, async (req: any, res) => {
    try {
      const userId = req.user.claims.sub;

      // Remove Gmail tokens from database
      await storage.updateUserGmailTokens(userId, {
        gmailConnected: false,
        gmailAccessToken: "",
        gmailRefreshToken: "",
        gmailTokenExpiry: new Date(),
        gmailEmail: "",
      });

      res.json({ message: "Gmail disconnected successfully" });
    } catch (error) {
      console.error("Error disconnecting Gmail:", error);
      res.status(500).json({ message: "Failed to disconnect Gmail" });
    }
  });

  // Gmail configuration endpoint
  app.get("/api/gmail/config", isAuthenticated, async (req: any, res) => {
    try {
      const userId = req.user.claims.sub;
      const gmailConfig = await storage.getUserGmailConfig(userId);
      
      res.json({
        isConnected: gmailConfig.isConnected,
        gmailEmail: gmailConfig.gmailEmail,
        lastSyncTime: new Date().toISOString(), // You can track this in the database if needed
      });
    } catch (error) {
      console.error("Error fetching Gmail config:", error);
      res.status(500).json({ message: "Failed to fetch Gmail config" });
    }
  });

  // Gmail sync endpoint
  app.post("/api/gmail/sync", isAuthenticated, async (req: any, res) => {
    try {
      const userId = req.user.claims.sub;
      const { maxResults = 50, syncAll = false } = req.body || {};
      
      // Create the sync service instance
      const gmailSync = new GmailSyncService();
      
      const result = await gmailSync.syncUserEmails(userId, { maxResults, syncAll });
      
      res.json({
        message: `Synced ${result.synced} email threads successfully`,
        synced: result.synced,
        errors: result.errors
      });
    } catch (error) {
      console.error("Error syncing Gmail:", error);
      res.status(500).json({ message: "Failed to sync Gmail: " + (error as Error).message });
    }
  });

  // Gmail disconnect endpoint (matches frontend expectation)
  app.post("/api/gmail/disconnect", isAuthenticated, async (req: any, res) => {
    try {
      const userId = req.user.claims.sub;

      // Remove all Gmail threads and associated data first
      const deletedCount = await storage.deleteThreadsByTag(userId, "gmail");
      console.log(`Deleted ${deletedCount} Gmail threads for user ${userId}`);

      // Remove Gmail tokens from database
      await storage.updateUserGmailTokens(userId, {
        gmailConnected: false,
        gmailAccessToken: "",
        gmailRefreshToken: "",
        gmailTokenExpiry: new Date(),
        gmailEmail: "",
      });

      res.json({ 
        message: "Gmail disconnected successfully",
        deletedThreads: deletedCount
      });
    } catch (error) {
      console.error("Error disconnecting Gmail:", error);
      res.status(500).json({ message: "Failed to disconnect Gmail" });
    }
  });

  // Customer routes
  app.get("/api/customers", isAuthenticated, async (req, res) => {
    try {
      const customers = await Customer.find().sort({ createdAt: -1 });
      res.json(customers);
    } catch (error) {
      console.error("Error fetching customers:", error);
      res.status(500).json({ message: "Failed to fetch customers" });
    }
  });

  app.get("/api/customers/:id", isAuthenticated, async (req, res) => {
    try {
      const customer = await Customer.findById(req.params.id);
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
      const newCustomer = new Customer(customerData);
      await newCustomer.save();
      res.status(201).json(newCustomer);
    } catch (error) {
      console.error("Error creating customer:", error);
      res.status(400).json({ message: "Invalid customer data" });
    }
  });

  // Thread routes
  app.get("/api/threads", isAuthenticated, async (req: any, res) => {
    try {
      const userId = req.user.claims.sub;
      const { status, priority, channel, assignedTo, search, sortBy, sortOrder, limit = 50, offset = 0 } = req.query;

      const query: any = { userId };

      if (status) query.status = status;
      if (priority) query.priority = priority;
      if (channel) query.channel = channel;
      if (assignedTo) query.assignedTo = assignedTo;
      if (search) {
        // This is a simple text search. For more advanced search, you'd use a text index in MongoDB.
        query.subject = { $regex: search, $options: 'i' };
      }

      const sort: any = {};
      if (sortBy) {
        sort[sortBy as string] = sortOrder === 'asc' ? 1 : -1;
      } else {
        sort.lastUpdated = -1; // Default sort
      }

      const threads = await Thread.find(query)
        .sort(sort)
        .skip(parseInt(offset as string))
        .limit(parseInt(limit as string))
        .populate('customerId'); // Populate customer details

      res.json(threads);
    } catch (error) {
      console.error("Error fetching threads:", error);
      res.status(500).json({ message: "Failed to fetch threads" });
    }
  });

  app.get("/api/threads/:id", isAuthenticated, async (req: any, res) => {
    try {
      const userId = req.user.claims.sub;
      const thread = await Thread.findOne({ _id: req.params.id, userId }).populate('customerId');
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
      const userId = req.user.claims.sub;
      const threadData = insertThreadSchema.parse({ ...req.body, userId });
      const newThread = new Thread(threadData);
      await newThread.save();
      res.status(201).json(newThread);
    } catch (error) {
      console.error("Error creating thread:", error);
      res.status(400).json({ message: "Invalid thread data" });
    }
  });

  app.patch("/api/threads/:id", isAuthenticated, async (req: any, res) => {
    try {
      const userId = req.user.claims.sub;
      const updatedThread = await Thread.findOneAndUpdate(
        { _id: req.params.id, userId },
        { $set: req.body },
        { new: true } // Return the updated document
      );

      if (!updatedThread) {
        return res.status(404).json({ message: "Thread not found" });
      }

      res.json(updatedThread);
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
        const userId = req.user.claims.sub;
        // First, ensure the user has access to this thread
        const thread = await Thread.findOne({ _id: req.params.threadId, userId });
        if (!thread) {
          return res.status(404).json({ message: "Thread not found" });
        }

        const messages = await Message.find({ threadId: req.params.threadId }).sort({ createdAt: 1 });
        res.json(messages);
      } catch (error) {
        console.error("Error fetching messages:", error);
        res.status(500).json({ message: "Failed to fetch messages" });
      }
    },
  );

  app.post("/api/messages", isAuthenticated, async (req: any, res) => {
    try {
      const userId = req.user.claims.sub;
      const messageData = insertMessageSchema.parse({ ...req.body, userId });

      // Ensure the user has access to the thread they are posting to
      const thread = await Thread.findOne({ _id: messageData.threadId, userId });
      if (!thread) {
        return res.status(404).json({ message: "Thread not found" });
      }

      const newMessage = new Message(messageData);
      await newMessage.save();

      // Also update the lastUpdated field on the parent thread
      thread.lastUpdated = new Date();
      await thread.save();

      // The WhatsApp sending logic can be re-integrated here later if needed

      res.status(201).json(newMessage);
    } catch (error) {
      console.error("Error creating message:", error);
      res.status(400).json({ message: "Invalid message data" });
    }
  });

  // Message search route
  app.get("/api/messages/search", isAuthenticated, async (req: any, res) => {
    try {
      const userId = req.user.claims.sub;
      const { q: query, limit } = searchMessageSchema.parse(req.query);

      const results = await Message.find({
        userId,
        text: { $regex: query.trim(), $options: 'i' }
      })
      .limit(limit)
      .sort({ createdAt: -1 });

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
        const userId = req.user.claims.sub;
        // First, ensure the user has access to this thread
        const thread = await Thread.findOne({ _id: req.params.threadId, userId });
        if (!thread) {
          return res.status(404).json({ message: "Thread not found" });
        }

        const triage = await AITriage.findOne({ threadId: req.params.threadId });
        res.json(triage);
      } catch (error) {
        console.error("Error fetching AI triage:", error);
        res.status(500).json({ message: "Failed to fetch AI triage" });
      }
    },
  );

  // Quick Reply routes
  app.get("/api/quick-replies", isAuthenticated, async (req: any, res) => {
    try {
      const userId = req.user.claims.sub;
      const { language } = req.query;
      const query: any = { createdBy: userId };

      if (language) {
        query.language = language;
      }

      const replies = await QuickReply.find(query);
      res.json(replies);
    } catch (error) {
      console.error("Error fetching quick replies:", error);
      res.status(500).json({ message: "Failed to fetch quick replies" });
    }
  });

  app.post("/api/quick-replies", isAuthenticated, async (req: any, res) => {
    try {
      const userId = req.user.claims.sub;
      const replyData = insertQuickReplySchema.parse({ ...req.body, createdBy: userId });
      const newReply = new QuickReply(replyData);
      await newReply.save();
      res.status(201).json(newReply);
    } catch (error) {
      console.error("Error creating quick reply:", error);
      res.status(400).json({ message: "Invalid quick reply data" });
    }
  });

  // Inventory routes
  app.get("/api/inventory", isAuthenticated, async (req, res) => {
    try {
      const items = await InventoryItem.find().sort({ createdAt: -1 });
      res.json(items);
    } catch (error) {
      console.error("Error fetching inventory:", error);
      res.status(500).json({ message: "Failed to fetch inventory" });
    }
  });

  app.post("/api/inventory", isAuthenticated, async (req, res) => {
    try {
      const itemData = insertInventoryItemSchema.parse(req.body);
      const newItem = new InventoryItem(itemData);
      await newItem.save();
      res.status(201).json(newItem);
    } catch (error) {
      console.error("Error creating inventory item:", error);
      res.status(400).json({ message: "Invalid inventory item data" });
    }
  });

  // Invoice routes - temporarily disabled (schema not available)
  // app.get('/api/invoices', isAuthenticated, async (req, res) => {
  //   try {
  //     const customerId = req.query.customerId as string;
  //     const invoices = await storage.getInvoices(customerId);
  //     res.json(invoices);
  //   } catch (error) {
  //     console.error("Error fetching invoices:", error);
  //     res.status(500).json({ message: "Failed to fetch invoices" });
  //   }
  // });

  // app.post('/api/invoices', isAuthenticated, async (req, res) => {
  //   try {
  //     const invoiceData = insertInvoiceSchema.parse(req.body);
  //     const invoice = await storage.createInvoice(invoiceData);
  //     res.status(201).json(invoice);
  //   } catch (error) {
  //     console.error("Error creating invoice:", error);
  //     res.status(400).json({ message: "Invalid invoice data" });
  //   }
  // });

  // Campaign routes
  app.get("/api/campaigns", isAuthenticated, async (req: any, res) => {
    try {
      const userId = req.user.claims.sub;
      const campaigns = await Campaign.find({ createdBy: userId }).sort({ createdAt: -1 });
      res.json(campaigns);
    } catch (error) {
      console.error("Error fetching campaigns:", error);
      res.status(500).json({ message: "Failed to fetch campaigns" });
    }
  });

  app.post("/api/campaigns", isAuthenticated, async (req: any, res) => {
    try {
      const userId = req.user.claims.sub;
      const campaignData = insertCampaignSchema.parse({ ...req.body, createdBy: userId });
      const newCampaign = new Campaign(campaignData);
      await newCampaign.save();
      res.status(201).json(newCampaign);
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

        // Create a simple summary based on message content
        const messageTexts = messages.map((m) => m.text || "").join(" ");
        const summary = {
          summary: `Thread contains ${messages.length} messages. ${messageTexts.length > 200 ? messageTexts.substring(0, 200) + "..." : messageTexts}`,
          keyPoints: [
            `Total messages: ${messages.length}`,
            `Channel: ${thread.channel}`,
            `Status: ${thread.status}`,
            `Priority: ${thread.priority}`,
          ],
          nextAction:
            thread.status === "open"
              ? "Respond to customer"
              : "Mark as resolved",
          sentiment: messages.length > 0 ? "neutral" : "neutral",
        };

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
                    autoTags: analysis.autoTags || [],
                    keyEntities: analysis.keyEntities || [],
                  });

                  // Update thread with AI tags and priority (with user isolation)
                  await storage.updateThread(userId, thread.id, {
                    tags: [...(thread.tags || []), ...(analysis.autoTags || [])],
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
      const config = await WhatsappConfig.findOne({ userId });

      if (!config) {
        const safeResponse: WhatsappClientConfig = {
          id: "",
          isConnected: false,
          isActive: false,
        };
        return res.json(safeResponse);
      }

      const safeResponse: WhatsappClientConfig = {
        id: config._id.toString(),
        isConnected: Boolean(config.accessToken && config.phoneNumberId && config.isActive),
        displayPhoneNumber: config.displayPhoneNumber || undefined,
        isActive: config.isActive,
      };

      res.json(safeResponse);
    } catch (error) {
      console.error("Error fetching WhatsApp config:", error);
      res.status(500).json({ message: "Failed to fetch WhatsApp configuration" });
    }
  });

  app.post("/api/whatsapp/config", isAuthenticated, async (req: any, res) => {
    try {
      const userId = req.user.claims.sub;
      const configData = insertWhatsappConfigSchema.parse({ ...req.body, userId });

      // Use findOneAndUpdate with upsert to create or update the config
      const config = await WhatsappConfig.findOneAndUpdate(
        { userId },
        { $set: configData },
        { new: true, upsert: true }
      );

      const safeResponse: WhatsappClientConfig = {
        id: config._id.toString(),
        isConnected: Boolean(config.accessToken && config.phoneNumberId && config.isActive),
        displayPhoneNumber: config.displayPhoneNumber || undefined,
        isActive: config.isActive,
      };

      res.status(201).json(safeResponse);
    } catch (error) {
      console.error("Error creating/updating WhatsApp config:", error);
      res.status(400).json({ message: "Invalid WhatsApp configuration data" });
    }
  });

  // Auth middleware
  await setupAuth(app);

  // Auth routes
  app.get("/api/auth/user", isAuthenticated, async (req: any, res) => {
    try {
      const userId = req.user.claims.sub;
      // Find user in MongoDB by their Replit ID
      let user = await User.findById(userId);

      // If user doesn't exist, create them
      if (!user) {
        user = new User({
          _id: userId,
          email: req.user.claims.email,
          firstName: req.user.claims.name?.split(' ')[0] || '',
          lastName: req.user.claims.name?.split(' ')[1] || '',
          profileImageUrl: req.user.claims.picture,
        });
        await user.save();
      }

      res.json(user);
    } catch (error) {
      console.error("Error fetching user:", error);
      res.status(500).json({ message: "Failed to fetch user" });
    }
  });

  */

  const httpServer = createServer(app);
  return httpServer;
}
