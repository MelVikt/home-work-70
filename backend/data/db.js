import mongoose from 'mongoose';
import dotenv from 'dotenv';

dotenv.config();

const MONGODB_CONNECTION = process.env.MONGODB_CONNECTION;

export async function connectToMongo() {
  try {
    await mongoose.connect(MONGODB_CONNECTION);
    console.log('Підключено до MongoDB через Mongoose');
  } catch (err) {
    console.error('Помилка підключення до MongoDB:', err);
    process.exit(1);
  }
}
