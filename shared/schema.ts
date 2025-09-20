import { sql } from 'drizzle-orm';
import {
  index,
  uniqueIndex,
  jsonb,
  pgTable,
  timestamp,
  varchar,
  text,
  integer,
  boolean,
  uuid,
  pgEnum,
} from "drizzle-orm/pg-core";
import { createInsertSchema } from "drizzle-zod";
import { z } from "zod";

// Session storage table (required for Replit Auth)
export const sessions = pgTable(
  "sessions",
  {
    sid: varchar("sid").primaryKey(),
    sess: jsonb("sess").notNull(),
    expire: timestamp("expire").notNull(),
  },
  (table) => [index("IDX_session_expire").on(table.expire)],
);

// User storage table (required for Replit Auth)
export const users = pgTable("users", {
  id: varchar("id").primaryKey().default(sql`gen_random_uuid()`),
  email: varchar("email").unique(),
  firstName: varchar("first_name"),
  lastName: varchar("last_name"),
  profileImageUrl: varchar("profile_image_url"),
  role: varchar("role").default('agent'),
  // Gmail integration fields
  gmailAccessToken: text("gmail_access_token"),
  gmailRefreshToken: text("gmail_refresh_token"),
  gmailTokenExpiry: timestamp("gmail_token_expiry"),
  gmailConnected: boolean("gmail_connected").default(false),
  gmailEmail: varchar("gmail_email"),
  gmailHistoryId: varchar("gmail_history_id"), // For incremental sync
  createdAt: timestamp("created_at").defaultNow(),
  updatedAt: timestamp("updated_at").defaultNow(),
});

// Enums
export const channelEnum = pgEnum('channel', ['whatsapp', 'email']);
export const languageEnum = pgEnum('language', ['en', 'hi', 'hi-hi']);
export const statusEnum = pgEnum('status', ['open', 'pending', 'snoozed', 'closed']);
export const priorityEnum = pgEnum('priority', ['p0', 'p1', 'p2']);
export const senderEnum = pgEnum('sender', ['business', 'customer']);
export const intentEnum = pgEnum('intent', ['new_order', 'order_status', 'return', 'complaint', 'general']);
export const sentimentEnum = pgEnum('sentiment', ['positive', 'neutral', 'negative']);
export const kycStatusEnum = pgEnum('kyc_status', ['unknown', 'verified', 'flagged']);

// Customers table
export const customers = pgTable("customers", {
  id: uuid("id").primaryKey().default(sql`gen_random_uuid()`),
  name: varchar("name").notNull(),
  phone: varchar("phone"),
  email: varchar("email"),
  locale: languageEnum("locale").default('en'),
  labels: text("labels").array().default(sql`'{}'::text[]`),
  lastOrderId: varchar("last_order_id"),
  kycStatus: kycStatusEnum("kyc_status").default('unknown'),
  createdAt: timestamp("created_at").defaultNow(),
  updatedAt: timestamp("updated_at").defaultNow(),
});

// Threads table
export const threads = pgTable("threads", {
  id: uuid("id").primaryKey().default(sql`gen_random_uuid()`),
  userId: varchar("user_id").references(() => users.id).notNull(), // CRITICAL: User isolation
  customerId: uuid("customer_id").references(() => customers.id).notNull(),
  channel: channelEnum("channel").notNull(),
  subject: varchar("subject"),
  lastUpdated: timestamp("last_updated").defaultNow(),
  status: statusEnum("status").default('open'),
  priority: priorityEnum("priority").default('p2'),
  tags: text("tags").array().default(sql`'{}'::text[]`),
  unreadCount: integer("unread_count").default(0),
  assignedTo: varchar("assigned_to").references(() => users.id),
  // Email-specific fields
  gmailThreadId: varchar("gmail_thread_id"), // Gmail thread ID for email conversations
  emailSubject: varchar("email_subject"), // Full email subject
  createdAt: timestamp("created_at").defaultNow(),
});

// Messages table
export const messages = pgTable("messages", {
  id: uuid("id").primaryKey().default(sql`gen_random_uuid()`),
  userId: varchar("user_id").references(() => users.id).notNull(), // CRITICAL: User isolation
  threadId: uuid("thread_id").references(() => threads.id).notNull(),
  channel: channelEnum("channel").notNull(),
  from: senderEnum("from").notNull(),
  customerId: uuid("customer_id").references(() => customers.id).notNull(),
  timestamp: timestamp("timestamp").defaultNow(),
  text: text("text"),
  media: jsonb("media"), // WhatsApp media and email attachments
  metadata: jsonb("metadata").default(sql`'{}'::jsonb`),
  language: languageEnum("language"),
  // Email-specific fields
  gmailMessageId: varchar("gmail_message_id"), // Gmail message ID
  htmlContent: text("html_content"), // Rich HTML email content
  emailTo: text("email_to").array(), // Email recipients
  emailCc: text("email_cc").array(), // Email CC recipients
  emailBcc: text("email_bcc").array(), // Email BCC recipients
  attachments: jsonb("attachments"), // Email attachments metadata
  createdAt: timestamp("created_at").defaultNow(),
});

// AI Triage table
export const aiTriage = pgTable("ai_triage", {
  id: uuid("id").primaryKey().default(sql`gen_random_uuid()`),
  threadId: uuid("thread_id").references(() => threads.id).notNull(),
  intent: intentEnum("intent").notNull(),
  sentiment: sentimentEnum("sentiment").notNull(),
  priorityScore: integer("priority_score").default(0),
  autoTags: text("auto_tags").array().default(sql`'{}'::text[]`),
  keyEntities: jsonb("key_entities").default(sql`'[]'::jsonb`),
  createdAt: timestamp("created_at").defaultNow(),
});

// Quick Replies table
export const quickReplies = pgTable("quick_replies", {
  id: uuid("id").primaryKey().default(sql`gen_random_uuid()`),
  title: varchar("title").notNull(),
  template: text("template").notNull(),
  language: languageEnum("language").default('en'),
  createdBy: varchar("created_by").references(() => users.id),
  createdAt: timestamp("created_at").defaultNow(),
});

// Inventory Items table
export const inventoryItems = pgTable("inventory_items", {
  id: uuid("id").primaryKey().default(sql`gen_random_uuid()`),
  sku: varchar("sku").unique().notNull(),
  name: varchar("name").notNull(),
  price: integer("price").notNull(),
  stock: integer("stock").default(0),
  createdAt: timestamp("created_at").defaultNow(),
  updatedAt: timestamp("updated_at").defaultNow(),
});


// WhatsApp Business configuration table
export const whatsappConfigs = pgTable("whatsapp_configs", {
  id: uuid("id").primaryKey().default(sql`gen_random_uuid()`),
  userId: varchar("user_id").references(() => users.id).notNull(),
  accessToken: text("access_token").notNull(),
  phoneNumberId: varchar("phone_number_id").notNull(),
  businessAccountId: varchar("business_account_id").notNull(),
  verifyToken: varchar("verify_token").notNull(),
  webhookUrl: varchar("webhook_url"),
  displayPhoneNumber: varchar("display_phone_number"),
  isActive: boolean("is_active").default(true),
  createdAt: timestamp("created_at").defaultNow(),
  updatedAt: timestamp("updated_at").defaultNow(),
});

// AI Summary table for caching LLM-generated summaries
export const aiSummaries = pgTable("ai_summaries", {
  id: uuid("id").primaryKey().default(sql`gen_random_uuid()`),
  threadId: uuid("thread_id").references(() => threads.id, { onDelete: 'cascade' }),
  userId: varchar("user_id").references(() => users.id).notNull(),
  summary: text("summary").notNull(),
  keyPoints: text("key_points").array().default(sql`'{}'::text[]`),
  nextAction: varchar("next_action"),
  sentiment: varchar("sentiment"),
  messageCount: integer("message_count").default(0),
  lastMessageAt: timestamp("last_message_at"),
  createdAt: timestamp("created_at").defaultNow(),
  updatedAt: timestamp("updated_at").defaultNow(),
}, (table) => ({
  // UNIQUE constraint for proper upsert behavior
  uniqueUserThread: uniqueIndex("unique_user_thread_summary").on(table.userId, table.threadId),
  // Performance indexes
  threadIdIdx: index("ai_summaries_thread_id_idx").on(table.threadId),
  userIdIdx: index("ai_summaries_user_id_idx").on(table.userId),
  updatedAtIdx: index("ai_summaries_updated_at_idx").on(table.updatedAt),
}));

// Campaigns table
export const campaigns = pgTable("campaigns", {
  id: uuid("id").primaryKey().default(sql`gen_random_uuid()`),
  name: varchar("name").notNull(),
  channel: channelEnum("channel").notNull(),
  template: text("template").notNull(),
  targetSegment: jsonb("target_segment").default(sql`'{}'::jsonb`),
  scheduledAt: timestamp("scheduled_at"),
  status: varchar("status").default('draft'),
  sentCount: integer("sent_count").default(0),
  deliveredCount: integer("delivered_count").default(0),
  readCount: integer("read_count").default(0),
  createdBy: varchar("created_by").references(() => users.id),
  createdAt: timestamp("created_at").defaultNow(),
});

// Enum type exports
export type Channel = typeof channelEnum.enumValues[number];
export type Language = typeof languageEnum.enumValues[number];
export type Status = typeof statusEnum.enumValues[number];
export type Priority = typeof priorityEnum.enumValues[number];
export type Sender = typeof senderEnum.enumValues[number];
export type Intent = typeof intentEnum.enumValues[number];
export type Sentiment = typeof sentimentEnum.enumValues[number];
export type KycStatus = typeof kycStatusEnum.enumValues[number];

// Type exports
export type UpsertUser = typeof users.$inferInsert;
export type User = typeof users.$inferSelect;

export type InsertCustomer = typeof customers.$inferInsert;
export type Customer = typeof customers.$inferSelect;

export type InsertThread = typeof threads.$inferInsert;
export type Thread = typeof threads.$inferSelect;

export type InsertMessage = typeof messages.$inferInsert;
export type Message = typeof messages.$inferSelect;

export type InsertAITriage = typeof aiTriage.$inferInsert;
export type AITriage = typeof aiTriage.$inferSelect;

export type InsertAISummary = typeof aiSummaries.$inferInsert;
export type AISummary = typeof aiSummaries.$inferSelect;

export type InsertQuickReply = typeof quickReplies.$inferInsert;
export type QuickReply = typeof quickReplies.$inferSelect;

export type InsertInventoryItem = typeof inventoryItems.$inferInsert;
export type InventoryItem = typeof inventoryItems.$inferSelect;


export type InsertWhatsappConfig = typeof whatsappConfigs.$inferInsert;
export type WhatsappConfig = typeof whatsappConfigs.$inferSelect;

export type InsertCampaign = typeof campaigns.$inferInsert;
export type Campaign = typeof campaigns.$inferSelect;

// Zod schemas
export const insertUserSchema = createInsertSchema(users).pick({
  email: true,
  firstName: true,
  lastName: true,
  profileImageUrl: true,
  role: true,
});

export const insertCustomerSchema = createInsertSchema(customers).pick({
  name: true,
  phone: true,
  email: true,
  locale: true,
  labels: true,
  lastOrderId: true,
  kycStatus: true,
});

export const insertThreadSchema = createInsertSchema(threads).pick({
  userId: true,
  customerId: true,
  channel: true,
  subject: true,
  status: true,
  priority: true,
  tags: true,
  assignedTo: true,
  // Gmail fields
  gmailThreadId: true,
  emailSubject: true,
});

export const insertMessageSchema = createInsertSchema(messages).pick({
  threadId: true,
  channel: true,
  from: true,
  customerId: true,
  text: true,
  media: true,
  metadata: true,
  language: true,
  // Gmail fields
  gmailMessageId: true,
  htmlContent: true,
  emailTo: true,
  emailCc: true,
  emailBcc: true,
  attachments: true,
  // Note: userId is omitted - it's added automatically by the server
});

export const insertQuickReplySchema = createInsertSchema(quickReplies).pick({
  title: true,
  template: true,
  language: true,
  createdBy: true,
});

export const insertInventoryItemSchema = createInsertSchema(inventoryItems).pick({
  sku: true,
  name: true,
  price: true,
  stock: true,
});


export const insertWhatsappConfigSchema = createInsertSchema(whatsappConfigs).pick({
  userId: true,
  accessToken: true,
  phoneNumberId: true,
  businessAccountId: true,
  verifyToken: true,
  displayPhoneNumber: true,
  isActive: true,
});

export const insertCampaignSchema = createInsertSchema(campaigns).pick({
  name: true,
  channel: true,
  template: true,
  targetSegment: true,
  scheduledAt: true,
  createdBy: true,
});

// Gmail user update schema for OAuth tokens
export const updateGmailUserSchema = z.object({
  gmailAccessToken: z.string(),
  gmailRefreshToken: z.string(),
  gmailTokenExpiry: z.date(),
  gmailConnected: z.boolean(),
  gmailEmail: z.string().email(),
  gmailHistoryId: z.string().optional(),
});

// Gmail config response for client (excludes sensitive tokens)
export const gmailClientConfigSchema = z.object({
  isConnected: z.boolean(),
  gmailEmail: z.string().email().optional(),
  lastSyncAt: z.string().optional(),
});

// Secure WhatsApp config response for client (excludes sensitive credentials)
export const whatsappClientConfigSchema = z.object({
  id: z.string(),
  isConnected: z.boolean(),
  displayPhoneNumber: z.string().optional(),
  isActive: z.boolean(),
});

export type UpdateGmailUser = z.infer<typeof updateGmailUserSchema>;
export type GmailClientConfig = z.infer<typeof gmailClientConfigSchema>;
export type WhatsappClientConfig = z.infer<typeof whatsappClientConfigSchema>;
