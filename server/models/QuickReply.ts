import mongoose, { Schema, Document } from 'mongoose';

// From your shared/schema.ts
const languageEnum = ['en', 'hi', 'hi-hi'];

export interface IQuickReply extends Document {
  title: string;
  template: string;
  language: 'en' | 'hi' | 'hi-hi';
  createdBy?: mongoose.Types.ObjectId;
  createdAt: Date;
  updatedAt: Date;
}

const QuickReplySchema: Schema = new Schema({
  title: { type: String, required: true },
  template: { type: String, required: true },
  language: { type: String, enum: languageEnum, default: 'en' },
  createdBy: { type: Schema.Types.ObjectId, ref: 'User' },
}, {
  timestamps: true
});

export default mongoose.model<IQuickReply>('QuickReply', QuickReplySchema);
