import mongoose, { Schema, Document } from 'mongoose';

// From your shared/schema.ts
const intentEnum = ['new_order', 'order_status', 'return', 'complaint', 'general'];
const sentimentEnum = ['positive', 'neutral', 'negative'];

export interface IAITriage extends Document {
  threadId: mongoose.Types.ObjectId;
  intent: 'new_order' | 'order_status' | 'return' | 'complaint' | 'general';
  sentiment: 'positive' | 'neutral' | 'negative';
  priorityScore: number;
  autoTags: string[];
  keyEntities: any;
  createdAt: Date;
  updatedAt: Date;
}

const AITriageSchema: Schema = new Schema({
  threadId: { type: Schema.Types.ObjectId, ref: 'Thread', required: true, unique: true, index: true },
  intent: { type: String, enum: intentEnum, required: true },
  sentiment: { type: String, enum: sentimentEnum, required: true },
  priorityScore: { type: Number, default: 0 },
  autoTags: { type: [String], default: [] },
  keyEntities: { type: Schema.Types.Mixed, default: [] },
}, {
  timestamps: true
});

export default mongoose.model<IAITriage>('AITriage', AITriageSchema);
