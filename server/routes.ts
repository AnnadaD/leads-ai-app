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
  insertInvoiceSchema,
  insertCampaignSchema,
} from "@shared/schema";

export async function registerRoutes(app: Express): Promise<Server> {
  // Auth middleware
  await setupAuth(app);

  // Auth routes
  app.get('/api/auth/user', isAuthenticated, async (req: any, res) => {
    try {
      const userId = req.user.claims.sub;
      const user = await storage.getUser(userId);
      res.json(user);
    } catch (error) {
      console.error("Error fetching user:", error);
      res.status(500).json({ message: "Failed to fetch user" });
    }
  });

  // Customer routes
  app.get('/api/customers', isAuthenticated, async (req, res) => {
    try {
      const customers = await storage.getCustomers();
      res.json(customers);
    } catch (error) {
      console.error("Error fetching customers:", error);
      res.status(500).json({ message: "Failed to fetch customers" });
    }
  });

  app.get('/api/customers/:id', isAuthenticated, async (req, res) => {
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

  app.post('/api/customers', isAuthenticated, async (req, res) => {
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
  app.get('/api/threads', isAuthenticated, async (req, res) => {
    try {
      const filters = {
        status: req.query.status as string,
        priority: req.query.priority as string,
        channel: req.query.channel as string,
        assignedTo: req.query.assignedTo as string,
        language: req.query.language as string,
        limit: req.query.limit ? parseInt(req.query.limit as string) : undefined,
        offset: req.query.offset ? parseInt(req.query.offset as string) : undefined,
      };
      
      const threads = await storage.getThreads(filters);
      res.json(threads);
    } catch (error) {
      console.error("Error fetching threads:", error);
      res.status(500).json({ message: "Failed to fetch threads" });
    }
  });

  app.get('/api/threads/:id', isAuthenticated, async (req, res) => {
    try {
      const thread = await storage.getThread(req.params.id);
      if (!thread) {
        return res.status(404).json({ message: "Thread not found" });
      }
      res.json(thread);
    } catch (error) {
      console.error("Error fetching thread:", error);
      res.status(500).json({ message: "Failed to fetch thread" });
    }
  });

  app.post('/api/threads', isAuthenticated, async (req, res) => {
    try {
      const threadData = insertThreadSchema.parse(req.body);
      const thread = await storage.createThread(threadData);
      res.status(201).json(thread);
    } catch (error) {
      console.error("Error creating thread:", error);
      res.status(400).json({ message: "Invalid thread data" });
    }
  });

  app.patch('/api/threads/:id', isAuthenticated, async (req, res) => {
    try {
      const thread = await storage.updateThread(req.params.id, req.body);
      res.json(thread);
    } catch (error) {
      console.error("Error updating thread:", error);
      res.status(500).json({ message: "Failed to update thread" });
    }
  });

  // Message routes
  app.get('/api/threads/:threadId/messages', isAuthenticated, async (req, res) => {
    try {
      const messages = await storage.getMessagesByThread(req.params.threadId);
      res.json(messages);
    } catch (error) {
      console.error("Error fetching messages:", error);
      res.status(500).json({ message: "Failed to fetch messages" });
    }
  });

  app.post('/api/messages', isAuthenticated, async (req, res) => {
    try {
      const messageData = insertMessageSchema.parse(req.body);
      const message = await storage.createMessage(messageData);
      res.status(201).json(message);
    } catch (error) {
      console.error("Error creating message:", error);
      res.status(400).json({ message: "Invalid message data" });
    }
  });

  // AI Triage routes
  app.get('/api/threads/:threadId/ai-triage', isAuthenticated, async (req, res) => {
    try {
      const triage = await storage.getAITriageByThread(req.params.threadId);
      res.json(triage);
    } catch (error) {
      console.error("Error fetching AI triage:", error);
      res.status(500).json({ message: "Failed to fetch AI triage" });
    }
  });

  // Quick Reply routes
  app.get('/api/quick-replies', isAuthenticated, async (req, res) => {
    try {
      const language = req.query.language as string;
      const replies = await storage.getQuickReplies(language);
      res.json(replies);
    } catch (error) {
      console.error("Error fetching quick replies:", error);
      res.status(500).json({ message: "Failed to fetch quick replies" });
    }
  });

  app.post('/api/quick-replies', isAuthenticated, async (req, res) => {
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
  app.get('/api/inventory', isAuthenticated, async (req, res) => {
    try {
      const items = await storage.getInventoryItems();
      res.json(items);
    } catch (error) {
      console.error("Error fetching inventory:", error);
      res.status(500).json({ message: "Failed to fetch inventory" });
    }
  });

  app.post('/api/inventory', isAuthenticated, async (req, res) => {
    try {
      const itemData = insertInventoryItemSchema.parse(req.body);
      const item = await storage.createInventoryItem(itemData);
      res.status(201).json(item);
    } catch (error) {
      console.error("Error creating inventory item:", error);
      res.status(400).json({ message: "Invalid inventory item data" });
    }
  });

  // Invoice routes
  app.get('/api/invoices', isAuthenticated, async (req, res) => {
    try {
      const customerId = req.query.customerId as string;
      const invoices = await storage.getInvoices(customerId);
      res.json(invoices);
    } catch (error) {
      console.error("Error fetching invoices:", error);
      res.status(500).json({ message: "Failed to fetch invoices" });
    }
  });

  app.post('/api/invoices', isAuthenticated, async (req, res) => {
    try {
      const invoiceData = insertInvoiceSchema.parse(req.body);
      const invoice = await storage.createInvoice(invoiceData);
      res.status(201).json(invoice);
    } catch (error) {
      console.error("Error creating invoice:", error);
      res.status(400).json({ message: "Invalid invoice data" });
    }
  });

  // Campaign routes
  app.get('/api/campaigns', isAuthenticated, async (req, res) => {
    try {
      const campaigns = await storage.getCampaigns();
      res.json(campaigns);
    } catch (error) {
      console.error("Error fetching campaigns:", error);
      res.status(500).json({ message: "Failed to fetch campaigns" });
    }
  });

  app.post('/api/campaigns', isAuthenticated, async (req, res) => {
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
  app.get('/api/analytics', isAuthenticated, async (req, res) => {
    try {
      const analytics = await storage.getAnalytics();
      res.json(analytics);
    } catch (error) {
      console.error("Error fetching analytics:", error);
      res.status(500).json({ message: "Failed to fetch analytics" });
    }
  });

  // AI Mock endpoints
  app.post('/api/ai/analyze-message', isAuthenticated, async (req, res) => {
    try {
      const { text, language } = req.body;
      
      // Mock AI analysis
      const analysis = {
        intent: 'order_status',
        sentiment: 'neutral',
        priorityScore: 65,
        autoTags: ['order-status'],
        keyEntities: [
          { type: 'orderId', value: '#12345' }
        ],
        language: language || 'en'
      };
      
      res.json(analysis);
    } catch (error) {
      console.error("Error analyzing message:", error);
      res.status(500).json({ message: "Failed to analyze message" });
    }
  });

  app.post('/api/ai/suggest-replies', isAuthenticated, async (req, res) => {
    try {
      const { threadId, language } = req.body;
      
      // Mock AI suggestions
      const suggestions = [
        {
          type: 'quick',
          text: 'Thank you for your inquiry. Let me check that for you.',
          confidence: 0.9
        },
        {
          type: 'empathetic',
          text: 'I understand your concern and I\'m here to help you resolve this.',
          confidence: 0.85
        },
        {
          type: 'informative',
          text: 'Based on your order details, here\'s the current status and what happens next.',
          confidence: 0.8
        }
      ];
      
      res.json(suggestions);
    } catch (error) {
      console.error("Error generating suggestions:", error);
      res.status(500).json({ message: "Failed to generate suggestions" });
    }
  });

  app.post('/api/ai/summarize-thread', isAuthenticated, async (req, res) => {
    try {
      const { threadId } = req.body;
      
      // Mock thread summary
      const summary = {
        summary: "Customer inquired about order status. Agent provided tracking information. Customer expressed satisfaction.",
        keyPoints: [
          "Order inquiry for #12345",
          "Status provided: Processing",
          "Customer satisfied with response"
        ],
        nextAction: "Mark as resolved",
        sentiment: "positive"
      };
      
      res.json(summary);
    } catch (error) {
      console.error("Error summarizing thread:", error);
      res.status(500).json({ message: "Failed to summarize thread" });
    }
  });

  const httpServer = createServer(app);
  return httpServer;
}
