import mongoose, { Schema, Document } from 'mongoose';

// From your shared/schema.ts
const channelEnum = ['whatsapp', 'email'];
const senderEnum = ['business', 'customer'];
const languageEnum = ['en', 'hi', 'hi-hi'];

export interface IMessage extends Document {
  userId: mongoose.Types.ObjectId; // Foreign Key to User
  threadId: mongoose.Types.ObjectId; // Foreign Key to Thread
  customerId: mongoose.Types.ObjectId; // Foreign Key to Customer
  channel: 'whatsapp' | 'email';
  from: 'business' | 'customer';
  timestamp: Date;
  text?: string;
  media?: any; // Flexible for WhatsApp media and email attachments
  metadata: any;
  language?: 'en' | 'hi' | 'hi-hi';
  // Email-specific fields
  gmailMessageId?: string;
  htmlContent?: string;
  emailTo?: string[];
  emailCc?: string[];
  emailBcc?: string[];
  attachments?: any;
  createdAt: Date;
  updatedAt: Date;
}

const MessageSchema: Schema = new Schema({
  userId: { type: Schema.Types.ObjectId, ref: 'User', required: true, index: true },
  threadId: { type: Schema.Types.ObjectId, ref: 'Thread', required: true, index: true },
  customerId: { type: Schema.Types.ObjectId, ref: 'Customer', required: true },
  channel: { type: String, enum: channelEnum, required: true },
  from: { type: String, enum: senderEnum, required: true },
  timestamp: { type: Date, default: Date.now },
  text: { type: String },
  media: { type: Schema.Types.Mixed },
  metadata: { type: Schema.Types.Mixed, default: {} },
  language: { type: String, enum: languageEnum },
  // Email-specific fields
  gmailMessageId: { type: String, unique: true, sparse: true },
  htmlContent: { type: String },
  emailTo: { type: [String] },
  emailCc: { type: [String] },
  emailBcc: { type: [String] },
  attachments: { type: Schema.Types.Mixed },
}, {
  timestamps: true // Automatically handles createdAt and updatedAt
});

export default mongoose.model<IMessage>('Message', MessageSchema);
