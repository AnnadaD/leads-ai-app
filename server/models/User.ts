import mongoose, { Schema, Document } from 'mongoose';

export interface IUser extends Document {
  email: string;
  firstName?: string;
  lastName?: string;
  profileImageUrl?: string;
  role: string;
  gmailAccessToken?: string;
  gmailRefreshToken?: string;
  gmailTokenExpiry?: Date;
  gmailConnected: boolean;
  gmailEmail?: string;
  gmailHistoryId?: string;
  createdAt: Date;
  updatedAt: Date;
}

const UserSchema: Schema = new Schema({
  email: { type: String, unique: true, sparse: true }, // Sparse index allows multiple nulls
  firstName: { type: String },
  lastName: { type: String },
  profileImageUrl: { type: String },
  role: { type: String, default: 'agent' },
  // Gmail integration fields
  gmailAccessToken: { type: String },
  gmailRefreshToken: { type: String },
  gmailTokenExpiry: { type: Date },
  gmailConnected: { type: Boolean, default: false },
  gmailEmail: { type: String },
  gmailHistoryId: { type: String }, // For incremental sync
}, {
  timestamps: true // Automatically handles createdAt and updatedAt
});

export default mongoose.model<IUser>('User', UserSchema);
