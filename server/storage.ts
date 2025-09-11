import {
  users,
  customers,
  threads,
  messages,
  aiTriage,
  quickReplies,
  inventoryItems,
  invoices,
  campaigns,
  whatsappConfigs,
  type User,
  type UpsertUser,
  type Customer,
  type InsertCustomer,
  type Thread,
  type InsertThread,
  type Message,
  type InsertMessage,
  type AITriage,
  type InsertAITriage,
  type QuickReply,
  type InsertQuickReply,
  type InventoryItem,
  type InsertInventoryItem,
  type Invoice,
  type InsertInvoice,
  type Campaign,
  type InsertCampaign,
  type WhatsappConfig,
  type InsertWhatsappConfig,
} from "@shared/schema";
import { db } from "./db";
import { eq, desc, and, or, ilike, sql, count } from "drizzle-orm";

export interface IStorage {
  // User operations (required for Replit Auth)
  getUser(id: string): Promise<User | undefined>;
  upsertUser(user: UpsertUser): Promise<User>;

  // Customer operations
  getCustomers(): Promise<Customer[]>;
  getCustomer(id: string): Promise<Customer | undefined>;
  createCustomer(customer: InsertCustomer): Promise<Customer>;
  updateCustomer(id: string, customer: Partial<InsertCustomer>): Promise<Customer>;

  // Thread operations
  getThreads(filters?: {
    status?: string;
    priority?: string;
    channel?: string;
    assignedTo?: string;
    tags?: string[];
    language?: string;
    search?: string;
    sortBy?: string;
    sortOrder?: string;
    limit?: number;
    offset?: number;
  }): Promise<Thread[]>;
  getThread(id: string): Promise<Thread | undefined>;
  createThread(thread: InsertThread): Promise<Thread>;
  updateThread(id: string, thread: Partial<InsertThread>): Promise<Thread>;

  // Message operations
  getMessagesByThread(threadId: string): Promise<Message[]>;
  createMessage(message: InsertMessage): Promise<Message>;
  searchMessages(query: string, limit?: number): Promise<{
    messages: Message[];
    threads: Thread[];
  }>;
  
  // AI Triage operations
  getAITriageByThread(threadId: string): Promise<AITriage | undefined>;
  createAITriage(triage: InsertAITriage): Promise<AITriage>;
  
  // Quick Reply operations
  getQuickReplies(language?: string): Promise<QuickReply[]>;
  createQuickReply(reply: InsertQuickReply): Promise<QuickReply>;
  
  // Inventory operations
  getInventoryItems(): Promise<InventoryItem[]>;
  getInventoryItem(id: string): Promise<InventoryItem | undefined>;
  createInventoryItem(item: InsertInventoryItem): Promise<InventoryItem>;
  
  // Invoice operations
  getInvoices(customerId?: string): Promise<Invoice[]>;
  createInvoice(invoice: InsertInvoice): Promise<Invoice>;
  
  // Campaign operations
  getCampaigns(): Promise<Campaign[]>;
  getCampaign(id: string): Promise<Campaign | undefined>;
  createCampaign(campaign: InsertCampaign): Promise<Campaign>;
  
  // Analytics operations
  getAnalytics(): Promise<{
    totalConversations: number;
    averageResponseTime: number;
    slaCompliance: number;
    sentimentDistribution: { positive: number; neutral: number; negative: number };
    channelDistribution: { whatsapp: number; email: number };
    languageDistribution: { en: number; hi: number; hinglish: number };
  }>;

  // WhatsApp operations
  getWhatsAppConfig(userId: string): Promise<WhatsappConfig | undefined>;
  createWhatsAppConfig(config: InsertWhatsappConfig): Promise<WhatsappConfig>;
  getCustomerByPhone(phone: string): Promise<Customer | undefined>;
  getThreadByCustomerAndChannel(customerId: string, channel: string): Promise<Thread | undefined>;
}

export class DatabaseStorage implements IStorage {
  // User operations (required for Replit Auth)
  async getUser(id: string): Promise<User | undefined> {
    const [user] = await db.select().from(users).where(eq(users.id, id));
    return user;
  }

  async upsertUser(userData: UpsertUser): Promise<User> {
    const [user] = await db
      .insert(users)
      .values(userData)
      .onConflictDoUpdate({
        target: users.id,
        set: {
          ...userData,
          updatedAt: new Date(),
        },
      })
      .returning();
    return user;
  }

  // Customer operations
  async getCustomers(): Promise<Customer[]> {
    return await db.select().from(customers).orderBy(desc(customers.updatedAt));
  }

  async getCustomer(id: string): Promise<Customer | undefined> {
    const [customer] = await db.select().from(customers).where(eq(customers.id, id));
    return customer;
  }

  async createCustomer(customer: InsertCustomer): Promise<Customer> {
    const [newCustomer] = await db.insert(customers).values(customer).returning();
    return newCustomer;
  }

  async updateCustomer(id: string, customer: Partial<InsertCustomer>): Promise<Customer> {
    const [updatedCustomer] = await db
      .update(customers)
      .set({ ...customer, updatedAt: new Date() })
      .where(eq(customers.id, id))
      .returning();
    return updatedCustomer;
  }

  // Thread operations
  async getThreads(filters?: {
    status?: string;
    priority?: string;
    channel?: string;
    assignedTo?: string;
    tags?: string[];
    language?: string;
    search?: string;
    sortBy?: string;
    sortOrder?: string;
    limit?: number;
    offset?: number;
  }): Promise<Thread[]> {
    // Build base query
    let query = db.select({
      id: threads.id,
      customerId: threads.customerId,
      channel: threads.channel,
      subject: threads.subject,
      lastUpdated: threads.lastUpdated,
      status: threads.status,
      priority: threads.priority,
      tags: threads.tags,
      unreadCount: threads.unreadCount,
      assignedTo: threads.assignedTo,
      createdAt: threads.createdAt,
      priorityScore: aiTriage.priorityScore
    }).from(threads)
    .leftJoin(aiTriage, eq(threads.id, aiTriage.threadId))
    .leftJoin(customers, eq(threads.customerId, customers.id));
    
    const conditions = [];
    
    if (filters?.status) {
      conditions.push(eq(threads.status, filters.status as any));
    }
    if (filters?.priority) {
      conditions.push(eq(threads.priority, filters.priority as any));
    }
    if (filters?.channel) {
      conditions.push(eq(threads.channel, filters.channel as any));
    }
    if (filters?.assignedTo) {
      conditions.push(eq(threads.assignedTo, filters.assignedTo));
    }
    if (filters?.search) {
      // Search in thread subject and customer name
      const searchTerm = `%${filters.search}%`;
      conditions.push(
        or(
          ilike(threads.subject, searchTerm),
          ilike(customers.name, searchTerm)
        )
      );
    }
    
    if (conditions.length > 0) {
      query = query.where(and(...conditions)) as typeof query;
    }
    
    // Apply sorting
    const sortOrder = filters?.sortOrder?.toLowerCase() === 'asc' ? 'asc' : 'desc';
    switch (filters?.sortBy) {
      case 'priority_score':
        if (sortOrder === 'asc') {
          query = query.orderBy(aiTriage.priorityScore) as typeof query;
        } else {
          query = query.orderBy(desc(aiTriage.priorityScore)) as typeof query;
        }
        break;
      case 'created':
        if (sortOrder === 'asc') {
          query = query.orderBy(threads.createdAt) as typeof query;
        } else {
          query = query.orderBy(desc(threads.createdAt)) as typeof query;
        }
        break;
      case 'updated':
      default:
        if (sortOrder === 'asc') {
          query = query.orderBy(threads.lastUpdated) as typeof query;
        } else {
          query = query.orderBy(desc(threads.lastUpdated)) as typeof query;
        }
        break;
    }
    
    if (filters?.limit) {
      query = query.limit(filters.limit) as typeof query;
    }
    
    if (filters?.offset) {
      query = query.offset(filters.offset) as typeof query;
    }
    
    const threadsData = await query;
    
    // Fetch customer data for each thread
    const threadsWithCustomers = await Promise.all(
      threadsData.map(async (thread) => {
        const customer = await this.getCustomer(thread.customerId);
        return {
          ...thread,
          customer: customer ? {
            id: customer.id,
            name: customer.name,
            phone: customer.phone,
            email: customer.email,
          } : null
        };
      })
    );
    
    return threadsWithCustomers;
  }

  async getThread(id: string): Promise<Thread | undefined> {
    const [thread] = await db.select().from(threads).where(eq(threads.id, id));
    return thread;
  }

  async createThread(thread: InsertThread): Promise<Thread> {
    const [newThread] = await db.insert(threads).values(thread).returning();
    return newThread;
  }

  async updateThread(id: string, thread: Partial<InsertThread>): Promise<Thread> {
    const [updatedThread] = await db
      .update(threads)
      .set({ ...thread, lastUpdated: new Date() })
      .where(eq(threads.id, id))
      .returning();
    return updatedThread;
  }

  // Message operations
  async getMessagesByThread(threadId: string): Promise<Message[]> {
    return await db
      .select()
      .from(messages)
      .where(eq(messages.threadId, threadId))
      .orderBy(messages.timestamp);
  }

  async createMessage(message: InsertMessage): Promise<Message> {
    const [newMessage] = await db.insert(messages).values(message).returning();
    
    // Update thread unread count and last updated
    await db
      .update(threads)
      .set({
        unreadCount: sql`${threads.unreadCount} + 1`,
        lastUpdated: new Date(),
      })
      .where(eq(threads.id, message.threadId));
    
    return newMessage;
  }

  async searchMessages(query: string, limit = 50): Promise<{
    messages: Message[];
    threads: Thread[];
  }> {
    // Search messages by text content
    const searchTerm = `%${query}%`;
    
    const foundMessages = await db
      .select()
      .from(messages)
      .where(ilike(messages.text, searchTerm))
      .orderBy(desc(messages.timestamp))
      .limit(limit);
    
    // Get unique thread IDs from found messages
    const threadIds = Array.from(new Set(foundMessages.map(msg => msg.threadId)));
    
    // Fetch thread details for these messages
    const foundThreads = threadIds.length > 0 
      ? await db
          .select()
          .from(threads)
          .where(sql`${threads.id} = ANY(${threadIds})`)
      : [];
    
    return {
      messages: foundMessages,
      threads: foundThreads,
    };
  }

  // AI Triage operations
  async getAITriageByThread(threadId: string): Promise<AITriage | undefined> {
    const [triage] = await db
      .select()
      .from(aiTriage)
      .where(eq(aiTriage.threadId, threadId))
      .orderBy(desc(aiTriage.createdAt))
      .limit(1);
    return triage;
  }

  async createAITriage(triage: InsertAITriage): Promise<AITriage> {
    const [newTriage] = await db.insert(aiTriage).values(triage).returning();
    return newTriage;
  }

  // Quick Reply operations
  async getQuickReplies(language?: string): Promise<QuickReply[]> {
    let query = db.select().from(quickReplies);
    
    if (language) {
      query = query.where(eq(quickReplies.language, language as any));
    }
    
    return await query.orderBy(quickReplies.title);
  }

  async createQuickReply(reply: InsertQuickReply): Promise<QuickReply> {
    const [newReply] = await db.insert(quickReplies).values(reply).returning();
    return newReply;
  }

  // Inventory operations
  async getInventoryItems(): Promise<InventoryItem[]> {
    return await db.select().from(inventoryItems).orderBy(inventoryItems.name);
  }

  async getInventoryItem(id: string): Promise<InventoryItem | undefined> {
    const [item] = await db.select().from(inventoryItems).where(eq(inventoryItems.id, id));
    return item;
  }

  async createInventoryItem(item: InsertInventoryItem): Promise<InventoryItem> {
    const [newItem] = await db.insert(inventoryItems).values(item).returning();
    return newItem;
  }

  // Invoice operations
  async getInvoices(customerId?: string): Promise<Invoice[]> {
    let query = db.select().from(invoices);
    
    if (customerId) {
      query = query.where(eq(invoices.customerId, customerId));
    }
    
    return await query.orderBy(desc(invoices.createdAt));
  }

  async createInvoice(invoice: InsertInvoice): Promise<Invoice> {
    const [newInvoice] = await db.insert(invoices).values(invoice).returning();
    return newInvoice;
  }

  // Campaign operations
  async getCampaigns(): Promise<Campaign[]> {
    return await db.select().from(campaigns).orderBy(desc(campaigns.createdAt));
  }

  async getCampaign(id: string): Promise<Campaign | undefined> {
    const [campaign] = await db.select().from(campaigns).where(eq(campaigns.id, id));
    return campaign;
  }

  async createCampaign(campaign: InsertCampaign): Promise<Campaign> {
    const [newCampaign] = await db.insert(campaigns).values(campaign).returning();
    return newCampaign;
  }

  // Analytics operations
  async getAnalytics(): Promise<{
    totalConversations: number;
    averageResponseTime: number;
    slaCompliance: number;
    sentimentDistribution: { positive: number; neutral: number; negative: number };
    channelDistribution: { whatsapp: number; instagram: number; sms: number; email: number };
    languageDistribution: { en: number; hi: number; hinglish: number };
  }> {
    // Total conversations
    const [{ count: totalConversations }] = await db
      .select({ count: count() })
      .from(threads);

    // Channel distribution
    const channelStats = await db
      .select({
        channel: threads.channel,
        count: count(),
      })
      .from(threads)
      .groupBy(threads.channel);

    const channelDistribution = {
      whatsapp: 0,
      instagram: 0,
      sms: 0,
      email: 0,
    };

    channelStats.forEach(stat => {
      channelDistribution[stat.channel] = stat.count;
    });

    // Sentiment distribution
    const sentimentStats = await db
      .select({
        sentiment: aiTriage.sentiment,
        count: count(),
      })
      .from(aiTriage)
      .groupBy(aiTriage.sentiment);

    const sentimentDistribution = {
      positive: 0,
      neutral: 0,
      negative: 0,
    };

    sentimentStats.forEach(stat => {
      sentimentDistribution[stat.sentiment] = stat.count;
    });

    // Language distribution
    const languageStats = await db
      .select({
        language: messages.language,
        count: count(),
      })
      .from(messages)
      .where(sql`${messages.language} IS NOT NULL`)
      .groupBy(messages.language);

    const languageDistribution = {
      en: 0,
      hi: 0,
      hinglish: 0,
    };

    languageStats.forEach(stat => {
      if (stat.language) {
        // Map language codes to display names
        const langKey = stat.language === 'hi-hi' ? 'hinglish' : stat.language;
        if (langKey in languageDistribution) {
          languageDistribution[langKey as keyof typeof languageDistribution] = stat.count;
        }
      }
    });

    return {
      totalConversations,
      averageResponseTime: 45, // Mock value - would need complex query to calculate
      slaCompliance: 87.5, // Mock value - would need SLA tracking
      sentimentDistribution,
      channelDistribution,
      languageDistribution,
    };
  }

  // WhatsApp operations
  async getWhatsAppConfig(userId: string): Promise<WhatsappConfig | undefined> {
    const [config] = await db
      .select()
      .from(whatsappConfigs)
      .where(and(eq(whatsappConfigs.userId, userId), eq(whatsappConfigs.isActive, true)))
      .orderBy(desc(whatsappConfigs.createdAt))
      .limit(1);
    return config;
  }

  async createWhatsAppConfig(configData: InsertWhatsappConfig): Promise<WhatsappConfig> {
    // Deactivate existing configs for this user
    await db
      .update(whatsappConfigs)
      .set({ isActive: false, updatedAt: new Date() })
      .where(eq(whatsappConfigs.userId, configData.userId));
    
    // Create new active config
    const [config] = await db
      .insert(whatsappConfigs)
      .values(configData)
      .returning();
    return config;
  }

  async getCustomerByPhone(phone: string): Promise<Customer | undefined> {
    const [customer] = await db
      .select()
      .from(customers)
      .where(eq(customers.phone, phone))
      .limit(1);
    return customer;
  }

  async getThreadByCustomerAndChannel(customerId: string, channel: string): Promise<Thread | undefined> {
    const [thread] = await db
      .select()
      .from(threads)
      .where(and(
        eq(threads.customerId, customerId),
        eq(threads.channel, channel as any),
        or(
          eq(threads.status, 'open'),
          eq(threads.status, 'pending'),
          eq(threads.status, 'snoozed')
        )
      ))
      .orderBy(desc(threads.lastUpdated))
      .limit(1);
    return thread;
  }

}

export const storage = new DatabaseStorage();
