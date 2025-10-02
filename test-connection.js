import mongoose from 'mongoose';
import dotenv from 'dotenv';

dotenv.config();

const MONGODB_URI = process.env.DATABASE_URL;

if (!MONGODB_URI) {
  console.error('Error: DATABASE_URL not found in .env file.');
  process.exit(1);
}

console.log('Attempting to connect to MongoDB...');
console.log('URI:', MONGODB_URI.replace(/:([^:@\/]+)@/, ':<password>@')); // Log URI without password

mongoose.connect(MONGODB_URI, {
  serverSelectionTimeoutMS: 10000 // 10 second timeout
}).then(() => {
  console.log('✅ MongoDB connection successful!');
  process.exit(0);
}).catch(err => {
  console.error('❌ MongoDB connection failed!');
  console.error(err);
  process.exit(1);
});
