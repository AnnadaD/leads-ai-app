import mongoose, { Schema, Document } from 'mongoose';

export interface IAISummary extends Document {
  threadId: mongoose.Types.ObjectId;
  userId: mongoose.Types.ObjectId;
  summary: string;
  keyPoints: string[];
  nextAction?: string;
  sentiment?: string;
  messageCount: number;
  lastMessageAt?: Date;
  createdAt: Date;
  updatedAt: Date;
}

const AISummarySchema: Schema = new Schema({
  threadId: { type: Schema.Types.ObjectId, ref: 'Thread', required: true },
  userId: { type: Schema.Types.ObjectId, ref: 'User', required: true },
  summary: { type: String, required: true },
  keyPoints: { type: [String], default: [] },
  nextAction: { type: String },
  sentiment: { type: String },
  messageCount: { type: Number, default: 0 },
  lastMessageAt: { type: Date },
}, {
  timestamps: true
});

AISummarySchema.index({ userId: 1, threadId: 1 }, { unique: true });

export default mongoose.model<IAISummary>('AISummary', AISummarySchema);
