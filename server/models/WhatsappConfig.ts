import mongoose, { Schema, Document } from 'mongoose';

export interface IWhatsappConfig extends Document {
  userId: mongoose.Types.ObjectId;
  accessToken: string;
  phoneNumberId: string;
  businessAccountId: string;
  verifyToken: string;
  webhookUrl?: string;
  displayPhoneNumber?: string;
  isActive: boolean;
  createdAt: Date;
  updatedAt: Date;
}

const WhatsappConfigSchema: Schema = new Schema({
  userId: { type: Schema.Types.ObjectId, ref: 'User', required: true, unique: true },
  accessToken: { type: String, required: true },
  phoneNumberId: { type: String, required: true },
  businessAccountId: { type: String, required: true },
  verifyToken: { type: String, required: true },
  webhookUrl: { type: String },
  displayPhoneNumber: { type: String },
  isActive: { type: Boolean, default: true },
}, {
  timestamps: true
});

export default mongoose.model<IWhatsappConfig>('WhatsappConfig', WhatsappConfigSchema);
