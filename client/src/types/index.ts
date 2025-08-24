/**
 * Additional type definitions for the CRM application
 */

import type { 
  User, 
  Customer, 
  Thread, 
  Message, 
  AITriage, 
  QuickReply, 
  InventoryItem, 
  Invoice, 
  Campaign 
} from '@shared/schema';

// Extended types with computed properties
export interface ExtendedThread extends Thread {
  customer?: Customer;
  lastMessage?: Message;
  aiTriage?: AITriage;
  slaStatus?: 'safe' | 'warning' | 'critical';
  responseTime?: number;
}

export interface ExtendedMessage extends Message {
  customer?: Customer;
  entities?: EntityMatch[];
  burstPosition?: 'first' | 'middle' | 'last' | 'single';
}

export interface ExtendedCustomer extends Customer {
  totalThreads?: number;
  lastInteraction?: string;
  lifetimeValue?: number;
  riskScore?: number;
}

// UI State types
export interface ThreadFilters {
  channel?: string;
  priority?: string;
  status?: string;
  language?: string;
  assignedTo?: string;
  tags?: string[];
  dateRange?: {
    start: string;
    end: string;
  };
}

export interface SearchState {
  query: string;
  filters: ThreadFilters;
  results: SearchResult[];
  isLoading: boolean;
  totalResults: number;
}

export interface SearchResult {
  type: 'thread' | 'customer' | 'message';
  id: string;
  title: string;
  snippet: string;
  relevanceScore: number;
  highlights: string[];
  metadata?: Record<string, any>;
}

// AI-related types
export interface EntityMatch {
  type: 'orderId' | 'sku' | 'pincode' | 'amount' | 'phone' | 'email' | 'upi';
  value: string;
  startIndex: number;
  endIndex: number;
  confidence: number;
}

export interface AIInsight {
  type: 'spike' | 'sla_risk' | 'sentiment_trend' | 'volume_alert' | 'pattern_detected';
  title: string;
  description: string;
  severity: 'low' | 'medium' | 'high' | 'critical';
  timestamp: string;
  metadata?: Record<string, any>;
}

export interface AISuggestion {
  id: string;
  type: 'reply' | 'action' | 'escalation' | 'tag';
  title: string;
  content: string;
  confidence: number;
  reasoning?: string;
  metadata?: Record<string, any>;
}

// Analytics types
export interface AnalyticsMetric {
  name: string;
  value: number;
  unit?: string;
  change?: {
    value: number;
    period: string;
    direction: 'up' | 'down' | 'neutral';
  };
  target?: number;
}

export interface ChartDataPoint {
  name: string;
  value: number;
  label?: string;
  color?: string;
  metadata?: Record<string, any>;
}

export interface TimeSeriesData {
  timestamp: string;
  value: number;
  label?: string;
  metadata?: Record<string, any>;
}

// Campaign types
export interface CampaignTemplate {
  id: string;
  name: string;
  channel: string;
  template: string;
  variables: string[];
  language: string;
  category: string;
  isApproved: boolean;
}

export interface CampaignTarget {
  type: 'all' | 'segment' | 'custom';
  criteria?: {
    customerLabels?: string[];
    lastPurchaseDate?: string;
    city?: string[];
    language?: string[];
    totalOrders?: { min?: number; max?: number };
  };
  customerIds?: string[];
  estimatedReach: number;
}

// Settings types
export interface UserPreferences {
  language: string;
  timezone: string;
  notifications: {
    newMessage: boolean;
    slaAlert: boolean;
    mention: boolean;
    dailySummary: boolean;
  };
  theme: 'light' | 'dark' | 'system';
  lowBandwidthMode: boolean;
  keyboardShortcuts: boolean;
}

export interface TeamMember {
  id: string;
  name: string;
  email: string;
  role: string;
  status: 'active' | 'inactive' | 'pending';
  permissions: string[];
  lastActive?: string;
  avatar?: string;
}

export interface AutomationRule {
  id: string;
  name: string;
  isActive: boolean;
  trigger: {
    type: 'message_received' | 'thread_created' | 'priority_changed' | 'tag_added';
    conditions: Record<string, any>;
  };
  actions: Array<{
    type: 'assign' | 'tag' | 'priority' | 'notify' | 'template_reply';
    parameters: Record<string, any>;
  }>;
  createdAt: string;
  createdBy: string;
  lastTriggered?: string;
  triggerCount: number;
}

// Real-time events
export interface RealtimeEvent {
  type: 'message_received' | 'thread_updated' | 'user_typing' | 'presence_changed';
  threadId?: string;
  userId?: string;
  data: any;
  timestamp: string;
}

export interface PresenceInfo {
  userId: string;
  status: 'online' | 'away' | 'busy' | 'offline';
  lastSeen?: string;
  currentThread?: string;
}

// Notification types
export interface Notification {
  id: string;
  type: 'info' | 'warning' | 'error' | 'success';
  title: string;
  message: string;
  timestamp: string;
  isRead: boolean;
  actions?: Array<{
    label: string;
    action: string;
    style?: 'primary' | 'secondary' | 'danger';
  }>;
  metadata?: Record<string, any>;
}

// File upload types
export interface FileUpload {
  id: string;
  file: File;
  progress: number;
  status: 'pending' | 'uploading' | 'completed' | 'error';
  url?: string;
  error?: string;
  metadata?: {
    type: string;
    size: number;
    duration?: number; // for audio/video
    dimensions?: { width: number; height: number }; // for images
  };
}

// Export/Import types
export interface ExportRequest {
  type: 'threads' | 'customers' | 'analytics' | 'messages';
  format: 'csv' | 'xlsx' | 'json';
  filters?: Record<string, any>;
  dateRange?: {
    start: string;
    end: string;
  };
  columns?: string[];
}

export interface ExportJob {
  id: string;
  status: 'pending' | 'processing' | 'completed' | 'failed';
  progress: number;
  downloadUrl?: string;
  error?: string;
  createdAt: string;
  completedAt?: string;
}

// Integration types
export interface ChannelIntegration {
  id: string;
  type: 'whatsapp' | 'instagram' | 'sms' | 'email';
  name: string;
  status: 'connected' | 'disconnected' | 'error' | 'pending';
  config: Record<string, any>;
  lastSyncAt?: string;
  error?: string;
  capabilities: string[];
  webhookUrl?: string;
}

export interface WebhookEvent {
  id: string;
  source: string;
  type: string;
  data: any;
  timestamp: string;
  processed: boolean;
  retryCount: number;
  error?: string;
}

// Voice and media types
export interface VoiceNote {
  id: string;
  messageId: string;
  duration: number;
  waveform: number[];
  transcript?: string;
  confidence?: number;
  language?: string;
  isProcessing: boolean;
}

export interface MediaAttachment {
  id: string;
  type: 'image' | 'video' | 'audio' | 'document';
  url: string;
  thumbnailUrl?: string;
  filename: string;
  size: number;
  mimeType: string;
  metadata?: Record<string, any>;
}

// Error handling
export interface AppError {
  code: string;
  message: string;
  details?: any;
  timestamp: string;
  userId?: string;
  context?: Record<string, any>;
}

export interface ErrorBoundaryState {
  hasError: boolean;
  error?: Error;
  errorInfo?: any;
}

// Performance monitoring
export interface PerformanceMetric {
  name: string;
  value: number;
  unit: string;
  timestamp: string;
  tags?: Record<string, string>;
}

// Feature flags
export interface FeatureFlag {
  name: string;
  enabled: boolean;
  rolloutPercentage?: number;
  conditions?: Record<string, any>;
  description?: string;
}

// API response wrappers
export interface ApiResponse<T = any> {
  data: T;
  success: boolean;
  message?: string;
  errors?: string[];
  metadata?: {
    total?: number;
    page?: number;
    limit?: number;
    hasMore?: boolean;
  };
}

export interface PaginatedResponse<T = any> {
  items: T[];
  total: number;
  page: number;
  limit: number;
  hasMore: boolean;
}

// Utility types
export type DeepPartial<T> = {
  [P in keyof T]?: T[P] extends object ? DeepPartial<T[P]> : T[P];
};

export type RequiredFields<T, K extends keyof T> = T & Required<Pick<T, K>>;

export type OptionalFields<T, K extends keyof T> = Omit<T, K> & Partial<Pick<T, K>>;

export type EntityType = 'user' | 'customer' | 'thread' | 'message' | 'campaign' | 'inventory';

export type ActionType = 'create' | 'read' | 'update' | 'delete' | 'export' | 'import';

export type Permission = `${EntityType}:${ActionType}`;
