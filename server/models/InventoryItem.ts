import mongoose, { Schema, Document } from 'mongoose';

export interface IInventoryItem extends Document {
  sku: string;
  name: string;
  price: number;
  stock: number;
  createdAt: Date;
  updatedAt: Date;
}

const InventoryItemSchema: Schema = new Schema({
  sku: { type: String, unique: true, required: true },
  name: { type: String, required: true },
  price: { type: Number, required: true },
  stock: { type: Number, default: 0 },
}, {
  timestamps: true
});

export default mongoose.model<IInventoryItem>('InventoryItem', InventoryItemSchema);
