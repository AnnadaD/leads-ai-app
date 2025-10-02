import mongoose, { Schema, Document } from 'mongoose';

// From your shared/schema.ts
const channelEnum = ['whatsapp', 'email'];
const statusEnum = ['open', 'pending', 'snoozed', 'closed'];
const priorityEnum = ['p0', 'p1', 'p2'];

export interface IThread extends Document {
  userId: mongoose.Types.ObjectId; // Foreign Key to User
  customerId: mongoose.Types.ObjectId; // Foreign Key to Customer
  channel: 'whatsapp' | 'email';
  subject?: string;
  lastUpdated: Date;
  status: 'open' | 'pending' | 'snoozed' | 'closed';
  priority: 'p0' | 'p1' | 'p2';
  tags: string[];
  unreadCount: number;
  assignedTo?: mongoose.Types.ObjectId; // Foreign Key to User
  // Email-specific fields
  gmailThreadId?: string;
  emailSubject?: string;
  createdAt: Date;
  updatedAt: Date;
}

const ThreadSchema: Schema = new Schema({
  userId: { type: Schema.Types.ObjectId, ref: 'User', required: true, index: true },
  customerId: { type: Schema.Types.ObjectId, ref: 'Customer', required: true, index: true },
  channel: { type: String, enum: channelEnum, required: true },
  subject: { type: String },
  lastUpdated: { type: Date, default: Date.now, index: true },
  status: { type: String, enum: statusEnum, default: 'open', index: true },
  priority: { type: String, enum: priorityEnum, default: 'p2' },
  tags: { type: [String], default: [] },
  unreadCount: { type: Number, default: 0 },
  assignedTo: { type: Schema.Types.ObjectId, ref: 'User' },
  // Email-specific fields
  gmailThreadId: { type: String, unique: true, sparse: true }, // Unique index for emails
  emailSubject: { type: String },
}, {
  timestamps: true // Automatically handles createdAt and updatedAt
});

export default mongoose.model<IThread>('Thread', ThreadSchema);
