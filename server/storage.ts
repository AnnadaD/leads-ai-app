import {
  users,
  customers,
  threads,
  messages,
  aiTriage,
  aiSummaries,
  quickReplies,
  inventoryItems,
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
  type AISummary,
  type InsertAISummary,
  type QuickReply,
  type InsertQuickReply,
  type InventoryItem,
  type InsertInventoryItem,
  type Campaign,
  type InsertCampaign,
  type WhatsappConfig,
  type InsertWhatsappConfig,
} from "@shared/schema";
import { db } from "./db";
import { eq, desc, and, or, ilike, sql, count, inArray, isNotNull } from "drizzle-orm";

export interface IStorage {
  // User operations (required for Replit Auth)
  getUser(id: string): Promise<User | undefined>;
  upsertUser(user: UpsertUser): Promise<User>;
  
  // Gmail operations
  updateUserGmailTokens(userId: string, gmailData: {
    gmailAccessToken: string;
    gmailRefreshToken: string;
    gmailTokenExpiry: Date;
    gmailConnected: boolean;
    gmailEmail: string;
    gmailHistoryId?: string;
  }): Promise<User>;
  getUserGmailConfig(userId: string): Promise<{
    isConnected: boolean;
    gmailEmail?: string;
    gmailAccessToken?: string;
    gmailRefreshToken?: string;
    gmailTokenExpiry?: Date;
  }>;

  // Customer operations
  getCustomers(): Promise<Customer[]>;
  getCustomer(id: string): Promise<Customer | undefined>;
  createCustomer(customer: InsertCustomer): Promise<Customer>;
  updateCustomer(id: string, customer: Partial<InsertCustomer>): Promise<Customer>;

  // Thread operations
  getThreads(userId: string, filters?: {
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
  getThread(userId: string, id: string): Promise<Thread | undefined>;
  createThread(userId: string, thread: InsertThread): Promise<Thread>;
  updateThread(userId: string, id: string, thread: Partial<InsertThread>): Promise<Thread>;
  deleteThreadsByTag(userId: string, tag: string): Promise<number>;

  // Message operations
  getMessagesByThread(userId: string, threadId: string): Promise<Message[]>;
  createMessage(userId: string, message: InsertMessage): Promise<Message>;
  searchMessages(userId: string, query: string, limit?: number): Promise<{
    messages: Message[];
    threads: Thread[];
  }>;
  
  // AI Triage operations
  getAITriageByThread(userId: string, threadId: string): Promise<AITriage | undefined>;
  createAITriage(userId: string, triage: InsertAITriage): Promise<AITriage>;
  
  // AI Summary operations - for caching LLM responses
  getAISummaryByThread(userId: string, threadId: string): Promise<AISummary | undefined>;
  createOrUpdateAISummary(userId: string, summary: InsertAISummary): Promise<AISummary>;
  
  // Quick Reply operations
  getQuickReplies(language?: string): Promise<QuickReply[]>;
  createQuickReply(reply: InsertQuickReply): Promise<QuickReply>;
  
  // Inventory operations
  getInventoryItems(): Promise<InventoryItem[]>;
  getInventoryItem(id: string): Promise<InventoryItem | undefined>;
  createInventoryItem(item: InsertInventoryItem): Promise<InventoryItem>;
  
  
  // Campaign operations
  getCampaigns(): Promise<Campaign[]>;
  getCampaign(id: string): Promise<Campaign | undefined>;
  createCampaign(campaign: InsertCampaign): Promise<Campaign>;
  
  // Analytics operations
  getAnalytics(userId: string): Promise<{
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
  getThreadByCustomerAndChannel(userId: string, customerId: string, channel: string): Promise<Thread | undefined>;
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
  async getThreads(userId: string, filters?: {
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
    let query = db.selectDistinct({
      id: threads.id,
      userId: threads.userId,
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
      // Gmail fields
      gmailThreadId: threads.gmailThreadId,
      emailSubject: threads.emailSubject,
      priorityScore: aiTriage.priorityScore
    }).from(threads)
    .leftJoin(aiTriage, eq(threads.id, aiTriage.threadId))
    .leftJoin(customers, eq(threads.customerId, customers.id));
    
    const conditions = [
      eq(threads.userId, userId) // CRITICAL: User isolation
    ];
    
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
    if (filters?.search && filters.search.trim()) {
      // Search in thread subject and customer name
      const searchTerm = `%${filters.search.trim()}%`;
      conditions.push(
        or(
          ilike(threads.subject, searchTerm),
          ilike(customers.name, searchTerm)
        )!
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
          userId: thread.userId || userId, // Ensure userId is present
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

  async getThread(userId: string, id: string): Promise<Thread | undefined> {
    const [thread] = await db.select().from(threads).where(
      and(eq(threads.id, id), eq(threads.userId, userId))
    );
    return thread;
  }

  async createThread(userId: string, thread: InsertThread): Promise<Thread> {
    const [newThread] = await db.insert(threads).values({
      ...thread,
      userId // CRITICAL: Auto-inject userId
    }).returning();
    return newThread;
  }

  async updateThread(userId: string, id: string, thread: Partial<InsertThread>): Promise<Thread> {
    const [updatedThread] = await db
      .update(threads)
      .set({ ...thread, lastUpdated: new Date() })
      .where(and(eq(threads.id, id), eq(threads.userId, userId)))
      .returning();
    return updatedThread;
  }

  async deleteThreadsByTag(userId: string, tag: string): Promise<number> {
    // For Gmail disconnect, use reliable gmailThreadId check (portable across all databases)
    const threadsToDelete = await db
      .select({ id: threads.id })
      .from(threads)
      .where(and(
        eq(threads.userId, userId),
        eq(threads.channel, 'email'),
        isNotNull(threads.gmailThreadId)
      ));

    if (threadsToDelete.length === 0) {
      return 0;
    }

    const threadIds = threadsToDelete.map(t => t.id);

    // Delete associated messages first (foreign key constraint)
    await db.delete(messages).where(
      and(
        eq(messages.userId, userId),
        inArray(messages.threadId, threadIds)
      )
    );

    // Delete associated AI triage data
    await db.delete(aiTriage).where(
      inArray(aiTriage.threadId, threadIds)
    );

    // Delete associated AI summaries
    await db.delete(aiSummaries).where(
      inArray(aiSummaries.threadId, threadIds)
    );

    // Finally delete the threads themselves
    const deletedThreads = await db
      .delete(threads)
      .where(and(
        eq(threads.userId, userId),
        eq(threads.channel, 'email'),
        isNotNull(threads.gmailThreadId)
      ))
      .returning();

    return deletedThreads.length;
  }

  // Message operations
  async getMessagesByThread(userId: string, threadId: string): Promise<Message[]> {
    return await db
      .select()
      .from(messages)
      .where(and(eq(messages.threadId, threadId), eq(messages.userId, userId)))
      .orderBy(messages.timestamp);
  }

  async createMessage(userId: string, message: InsertMessage): Promise<Message> {
    const [newMessage] = await db.insert(messages).values({
      ...message,
      userId // CRITICAL: Auto-inject userId
    }).returning();
    
    // Update thread unread count and last updated (with user isolation)
    await db
      .update(threads)
      .set({
        unreadCount: sql`${threads.unreadCount} + 1`,
        lastUpdated: new Date(),
      })
      .where(and(eq(threads.id, message.threadId), eq(threads.userId, userId)));
    
    return newMessage;
  }

  async searchMessages(userId: string, query: string, limit = 50): Promise<{
    messages: Message[];
    threads: Thread[];
  }> {
    // Search messages by text content (with user isolation)
    const searchTerm = `%${query}%`;
    
    const foundMessages = await db
      .select()
      .from(messages)
      .where(and(
        ilike(messages.text, searchTerm),
        eq(messages.userId, userId)
      ))
      .orderBy(desc(messages.timestamp))
      .limit(limit);
    
    // Get unique thread IDs from found messages
    const threadIds = Array.from(new Set(foundMessages.map(msg => msg.threadId)));
    
    // Fetch thread details for these messages (with user isolation)
    const foundThreads = threadIds.length > 0 
      ? await db
          .select()
          .from(threads)
          .where(and(
            sql`${threads.id} = ANY(${threadIds})`,
            eq(threads.userId, userId)
          ))
      : [];
    
    return {
      messages: foundMessages,
      threads: foundThreads,
    };
  }

  // AI Triage operations
  async getAITriageByThread(userId: string, threadId: string): Promise<AITriage | undefined> {
    const [triage] = await db
      .select()
      .from(aiTriage)
      .leftJoin(threads, eq(aiTriage.threadId, threads.id))
      .where(and(
        eq(aiTriage.threadId, threadId),
        eq(threads.userId, userId)
      ))
      .orderBy(desc(aiTriage.createdAt))
      .limit(1);
    return triage ? triage.ai_triage : undefined;
  }

  async createAITriage(userId: string, triage: InsertAITriage): Promise<AITriage> {
    // Verify the thread belongs to the user before creating AI triage
    const thread = await this.getThread(userId, triage.threadId);
    if (!thread) {
      throw new Error('Thread not found or access denied');
    }
    
    const [newTriage] = await db.insert(aiTriage).values(triage).returning();
    return newTriage;
  }

  // AI Summary operations - for caching LLM responses
  async getAISummaryByThread(userId: string, threadId: string): Promise<AISummary | undefined> {
    const [summary] = await db
      .select()
      .from(aiSummaries)
      .leftJoin(threads, eq(aiSummaries.threadId, threads.id))
      .where(and(
        eq(aiSummaries.threadId, threadId),
        eq(threads.userId, userId)
      ))
      .orderBy(desc(aiSummaries.updatedAt))
      .limit(1);
    return summary ? summary.ai_summaries : undefined;
  }

  async createOrUpdateAISummary(userId: string, summary: InsertAISummary): Promise<AISummary> {
    // Verify the thread belongs to the user
    const thread = await this.getThread(userId, summary.threadId!);
    if (!thread) {
      throw new Error('Thread not found or access denied');
    }

    // Use atomic upsert to prevent race conditions at scale
    const [result] = await db
      .insert(aiSummaries)
      .values({ ...summary, updatedAt: new Date() })
      .onConflictDoUpdate({
        target: [aiSummaries.userId, aiSummaries.threadId],
        set: {
          summary: summary.summary,
          keyPoints: summary.keyPoints,
          nextAction: summary.nextAction,
          sentiment: summary.sentiment,
          messageCount: summary.messageCount,
          lastMessageAt: summary.lastMessageAt,
          updatedAt: new Date(),
        }
      })
      .returning();
    
    return result;
  }

  // Quick Reply operations
  async getQuickReplies(language?: string): Promise<QuickReply[]> {
    let query = db.select().from(quickReplies);
    
    if (language) {
      return await db.select().from(quickReplies)
        .where(eq(quickReplies.language, language as any))
        .orderBy(quickReplies.title);
    }
    
    return await db.select().from(quickReplies).orderBy(quickReplies.title);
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
  async getAnalytics(userId: string): Promise<{
    totalConversations: number;
    averageResponseTime: number;
    slaCompliance: number;
    sentimentDistribution: { positive: number; neutral: number; negative: number };
    channelDistribution: { whatsapp: number; instagram: number; sms: number; email: number };
    languageDistribution: { en: number; hi: number; hinglish: number };
  }> {
    // Total conversations (user-specific)
    const [{ count: totalConversations }] = await db
      .select({ count: count() })
      .from(threads)
      .where(eq(threads.userId, userId));

    // Channel distribution (user-specific)
    const channelStats = await db
      .select({
        channel: threads.channel,
        count: count(),
      })
      .from(threads)
      .where(eq(threads.userId, userId))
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

    // Sentiment distribution (user-specific)
    const sentimentStats = await db
      .select({
        sentiment: aiTriage.sentiment,
        count: count(),
      })
      .from(aiTriage)
      .leftJoin(threads, eq(aiTriage.threadId, threads.id))
      .where(eq(threads.userId, userId))
      .groupBy(aiTriage.sentiment);

    const sentimentDistribution = {
      positive: 0,
      neutral: 0,
      negative: 0,
    };

    sentimentStats.forEach(stat => {
      sentimentDistribution[stat.sentiment] = stat.count;
    });

    // Language distribution (user-specific)
    const languageStats = await db
      .select({
        language: messages.language,
        count: count(),
      })
      .from(messages)
      .where(and(
        sql`${messages.language} IS NOT NULL`,
        eq(messages.userId, userId)
      ))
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

  async getThreadByCustomerAndChannel(userId: string, customerId: string, channel: string): Promise<Thread | undefined> {
    const [thread] = await db
      .select()
      .from(threads)
      .where(and(
        eq(threads.userId, userId),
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

  // Gmail operations implementation
  async updateUserGmailTokens(userId: string, gmailData: {
    gmailAccessToken: string;
    gmailRefreshToken: string;
    gmailTokenExpiry: Date;
    gmailConnected: boolean;
    gmailEmail: string;
    gmailHistoryId?: string;
  }): Promise<User> {
    const [updatedUser] = await db
      .update(users)
      .set({
        gmailAccessToken: gmailData.gmailAccessToken,
        gmailRefreshToken: gmailData.gmailRefreshToken,
        gmailTokenExpiry: gmailData.gmailTokenExpiry,
        gmailConnected: gmailData.gmailConnected,
        gmailEmail: gmailData.gmailEmail,
        gmailHistoryId: gmailData.gmailHistoryId,
        updatedAt: new Date(),
      })
      .where(eq(users.id, userId))
      .returning();
    return updatedUser;
  }

  async getUserGmailConfig(userId: string): Promise<{
    isConnected: boolean;
    gmailEmail?: string;
    gmailAccessToken?: string;
    gmailRefreshToken?: string;
    gmailTokenExpiry?: Date;
    gmailHistoryId?: string;
  }> {
    const [user] = await db
      .select({
        gmailConnected: users.gmailConnected,
        gmailEmail: users.gmailEmail,
        gmailAccessToken: users.gmailAccessToken,
        gmailRefreshToken: users.gmailRefreshToken,
        gmailTokenExpiry: users.gmailTokenExpiry,
        gmailHistoryId: users.gmailHistoryId,
      })
      .from(users)
      .where(eq(users.id, userId))
      .limit(1);

    if (!user) {
      return { isConnected: false };
    }

    return {
      isConnected: user.gmailConnected || false,
      gmailEmail: user.gmailEmail || undefined,
      gmailAccessToken: user.gmailAccessToken || undefined,
      gmailRefreshToken: user.gmailRefreshToken || undefined,
      gmailTokenExpiry: user.gmailTokenExpiry || undefined,
      gmailHistoryId: user.gmailHistoryId || undefined,
    };
  }

}

export const storage = new DatabaseStorage();
