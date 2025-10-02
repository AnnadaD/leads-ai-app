import mongoose, { Schema, Document } from 'mongoose';

// From your shared/schema.ts
const languageEnum = ['en', 'hi', 'hi-hi'];
const kycStatusEnum = ['unknown', 'verified', 'flagged'];

export interface ICustomer extends Document {
  name: string;
  phone?: string;
  email?: string;
  locale: 'en' | 'hi' | 'hi-hi';
  labels: string[];
  lastOrderId?: string;
  kycStatus: 'unknown' | 'verified' | 'flagged';
  createdAt: Date;
  updatedAt: Date;
}

const CustomerSchema: Schema = new Schema({
  name: { type: String, required: true },
  phone: { type: String },
  email: { type: String },
  locale: { type: String, enum: languageEnum, default: 'en' },
  labels: { type: [String], default: [] },
  lastOrderId: { type: String },
  kycStatus: { type: String, enum: kycStatusEnum, default: 'unknown' },
}, {
  timestamps: true // Automatically handles createdAt and updatedAt
});

export default mongoose.model<ICustomer>('Customer', CustomerSchema);
