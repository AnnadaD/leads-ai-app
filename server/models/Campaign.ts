import mongoose, { Schema, Document } from 'mongoose';

// From your shared/schema.ts
const channelEnum = ['whatsapp', 'email'];

export interface ICampaign extends Document {
  name: string;
  channel: 'whatsapp' | 'email';
  template: string;
  targetSegment: any;
  scheduledAt?: Date;
  status: string;
  sentCount: number;
  deliveredCount: number;
  readCount: number;
  createdBy?: mongoose.Types.ObjectId;
  createdAt: Date;
  updatedAt: Date;
}

const CampaignSchema: Schema = new Schema({
  name: { type: String, required: true },
  channel: { type: String, enum: channelEnum, required: true },
  template: { type: String, required: true },
  targetSegment: { type: Schema.Types.Mixed, default: {} },
  scheduledAt: { type: Date },
  status: { type: String, default: 'draft' },
  sentCount: { type: Number, default: 0 },
  deliveredCount: { type: Number, default: 0 },
  readCount: { type: Number, default: 0 },
  createdBy: { type: Schema.Types.ObjectId, ref: 'User' },
}, {
  timestamps: true
});

export default mongoose.model<ICampaign>('Campaign', CampaignSchema);
