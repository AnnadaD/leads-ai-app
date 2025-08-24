/**
 * Application constants and configuration
 */

// Channel configurations
export const CHANNELS = {
  WHATSAPP: 'whatsapp',
  INSTAGRAM: 'instagram',
  SMS: 'sms',
  EMAIL: 'email'
} as const;

export const CHANNEL_LABELS = {
  [CHANNELS.WHATSAPP]: 'WhatsApp',
  [CHANNELS.INSTAGRAM]: 'Instagram',
  [CHANNELS.SMS]: 'SMS',
  [CHANNELS.EMAIL]: 'Email'
} as const;

export const CHANNEL_COLORS = {
  [CHANNELS.WHATSAPP]: 'bg-green-500',
  [CHANNELS.INSTAGRAM]: 'bg-pink-500',
  [CHANNELS.SMS]: 'bg-blue-500',
  [CHANNELS.EMAIL]: 'bg-gray-500'
} as const;

// Priority levels
export const PRIORITIES = {
  P0: 'p0',
  P1: 'p1',
  P2: 'p2'
} as const;

export const PRIORITY_LABELS = {
  [PRIORITIES.P0]: 'Critical',
  [PRIORITIES.P1]: 'High',
  [PRIORITIES.P2]: 'Normal'
} as const;

export const PRIORITY_COLORS = {
  [PRIORITIES.P0]: 'bg-red-500',
  [PRIORITIES.P1]: 'bg-yellow-500',
  [PRIORITIES.P2]: 'bg-green-500'
} as const;

// Thread statuses
export const THREAD_STATUSES = {
  OPEN: 'open',
  PENDING: 'pending',
  SNOOZED: 'snoozed',
  CLOSED: 'closed'
} as const;

export const THREAD_STATUS_LABELS = {
  [THREAD_STATUSES.OPEN]: 'Open',
  [THREAD_STATUSES.PENDING]: 'Pending',
  [THREAD_STATUSES.SNOOZED]: 'Snoozed',
  [THREAD_STATUSES.CLOSED]: 'Closed'
} as const;

// Languages
export const LANGUAGES = {
  ENGLISH: 'en',
  HINDI: 'hi',
  HINGLISH: 'hi-hi'
} as const;

export const LANGUAGE_LABELS = {
  [LANGUAGES.ENGLISH]: 'English',
  [LANGUAGES.HINDI]: 'हिंदी',
  [LANGUAGES.HINGLISH]: 'Hinglish'
} as const;

// AI intents
export const AI_INTENTS = {
  NEW_ORDER: 'new_order',
  ORDER_STATUS: 'order_status',
  RETURN: 'return',
  COMPLAINT: 'complaint',
  GENERAL: 'general'
} as const;

export const AI_INTENT_LABELS = {
  [AI_INTENTS.NEW_ORDER]: 'New Order',
  [AI_INTENTS.ORDER_STATUS]: 'Order Status',
  [AI_INTENTS.RETURN]: 'Return/Refund',
  [AI_INTENTS.COMPLAINT]: 'Complaint',
  [AI_INTENTS.GENERAL]: 'General Inquiry'
} as const;

// Sentiment
export const SENTIMENTS = {
  POSITIVE: 'positive',
  NEUTRAL: 'neutral',
  NEGATIVE: 'negative'
} as const;

export const SENTIMENT_LABELS = {
  [SENTIMENTS.POSITIVE]: 'Positive',
  [SENTIMENTS.NEUTRAL]: 'Neutral',
  [SENTIMENTS.NEGATIVE]: 'Negative'
} as const;

export const SENTIMENT_COLORS = {
  [SENTIMENTS.POSITIVE]: 'text-green-500',
  [SENTIMENTS.NEUTRAL]: 'text-yellow-500',
  [SENTIMENTS.NEGATIVE]: 'text-red-500'
} as const;

// User roles
export const USER_ROLES = {
  AGENT: 'agent',
  MANAGER: 'manager',
  OWNER: 'owner'
} as const;

export const USER_ROLE_LABELS = {
  [USER_ROLES.AGENT]: 'Agent',
  [USER_ROLES.MANAGER]: 'Manager',
  [USER_ROLES.OWNER]: 'Owner'
} as const;

// SLA configurations
export const SLA_CONFIG = {
  DEFAULT_RESPONSE_TIME_HOURS: 4,
  CRITICAL_RESPONSE_TIME_HOURS: 1,
  HIGH_PRIORITY_RESPONSE_TIME_HOURS: 2,
  WARNING_THRESHOLD_HOURS: 2
} as const;

// Message burst configuration
export const BURST_CONFIG = {
  DEFAULT_WINDOW_MINUTES: 2,
  MAX_BURST_DURATION_MINUTES: 30,
  MAX_MESSAGES_PER_BURST: 10
} as const;

// File upload configuration
export const UPLOAD_CONFIG = {
  MAX_FILE_SIZE_MB: 10,
  ALLOWED_IMAGE_TYPES: ['image/jpeg', 'image/png', 'image/gif', 'image/webp'],
  ALLOWED_DOCUMENT_TYPES: ['application/pdf', 'application/msword', 'application/vnd.openxmlformats-officedocument.wordprocessingml.document'],
  ALLOWED_AUDIO_TYPES: ['audio/mpeg', 'audio/wav', 'audio/ogg']
} as const;

// India-specific constants
export const INDIA_CONFIG = {
  CURRENCY_SYMBOL: '₹',
  CURRENCY_CODE: 'INR',
  PINCODE_PATTERN: /^\d{6}$/,
  MOBILE_PATTERN: /^(\+91|91)?[6-9]\d{9}$/,
  GST_PATTERN: /^[0-9]{2}[A-Z]{5}[0-9]{4}[A-Z]{1}[1-9A-Z]{1}Z[0-9A-Z]{1}$/,
  UPI_ID_PATTERN: /^[a-zA-Z0-9.\-_]{2,256}@[a-zA-Z]{2,64}$/
} as const;

// Keyboard shortcuts
export const KEYBOARD_SHORTCUTS = {
  NEXT_THREAD: 'j',
  PREV_THREAD: 'k',
  ASSIGN_THREAD: 'a',
  TAG_THREAD: 't',
  QUICK_REPLY: 'e',
  SNOOZE_THREAD: 's',
  SEND_MESSAGE: 'cmd+enter',
  SEARCH: 'cmd+k'
} as const;

// Feature flags
export const FEATURE_FLAGS = {
  SEMANTIC_SEARCH_V2: 'semanticSearchV2',
  ADVANCED_AI_SUGGESTIONS: 'advancedAISuggestions',
  VOICE_TRANSCRIPTION: 'voiceTranscription',
  REAL_TIME_COLLABORATION: 'realTimeCollaboration',
  ANALYTICS_V2: 'analyticsV2'
} as const;

// API endpoints
export const API_ENDPOINTS = {
  // Auth
  LOGIN: '/api/login',
  LOGOUT: '/api/logout',
  USER: '/api/auth/user',
  
  // Core entities
  CUSTOMERS: '/api/customers',
  THREADS: '/api/threads',
  MESSAGES: '/api/messages',
  
  // AI services
  AI_ANALYZE: '/api/ai/analyze-message',
  AI_SUGGEST: '/api/ai/suggest-replies',
  AI_SUMMARIZE: '/api/ai/summarize-thread',
  
  // Other services
  QUICK_REPLIES: '/api/quick-replies',
  INVENTORY: '/api/inventory',
  INVOICES: '/api/invoices',
  CAMPAIGNS: '/api/campaigns',
  ANALYTICS: '/api/analytics'
} as const;

// Polling intervals (in milliseconds)
export const POLLING_INTERVALS = {
  THREADS: 30000, // 30 seconds
  MESSAGES: 5000,  // 5 seconds
  ANALYTICS: 300000, // 5 minutes
  AI_INSIGHTS: 60000 // 1 minute
} as const;

// Local storage keys
export const STORAGE_KEYS = {
  DARK_MODE: 'darkMode',
  LANGUAGE: 'selectedLanguage',
  SIDEBAR_WIDTH: 'sidebarWidth',
  THREAD_FILTERS: 'threadFilters',
  USER_PREFERENCES: 'userPreferences'
} as const;

// Validation rules
export const VALIDATION_RULES = {
  MIN_MESSAGE_LENGTH: 1,
  MAX_MESSAGE_LENGTH: 4000,
  MIN_CUSTOMER_NAME_LENGTH: 2,
  MAX_CUSTOMER_NAME_LENGTH: 100,
  MIN_THREAD_SUBJECT_LENGTH: 3,
  MAX_THREAD_SUBJECT_LENGTH: 200
} as const;

// Error messages
export const ERROR_MESSAGES = {
  NETWORK_ERROR: 'Network error. Please check your connection.',
  UNAUTHORIZED: 'You are not authorized to perform this action.',
  NOT_FOUND: 'The requested resource was not found.',
  VALIDATION_ERROR: 'Please check your input and try again.',
  SERVER_ERROR: 'Server error. Please try again later.',
  FILE_TOO_LARGE: 'File size is too large. Maximum size is 10MB.',
  INVALID_FILE_TYPE: 'Invalid file type. Please select a supported file.',
  RATE_LIMIT_EXCEEDED: 'Too many requests. Please wait before trying again.'
} as const;

// Success messages
export const SUCCESS_MESSAGES = {
  MESSAGE_SENT: 'Message sent successfully.',
  THREAD_UPDATED: 'Thread updated successfully.',
  CUSTOMER_CREATED: 'Customer created successfully.',
  SETTINGS_SAVED: 'Settings saved successfully.',
  FILE_UPLOADED: 'File uploaded successfully.',
  EXPORT_COMPLETED: 'Export completed successfully.'
} as const;

// Default values
export const DEFAULTS = {
  THREAD_LIMIT: 50,
  MESSAGE_LIMIT: 100,
  SEARCH_DEBOUNCE_MS: 300,
  NOTIFICATION_DURATION_MS: 5000,
  RETRY_ATTEMPTS: 3,
  RETRY_DELAY_MS: 1000
} as const;
