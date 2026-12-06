import mongoose from 'mongoose';
import { env, isMongoConfigured } from './env.js';

let lastDbError = null;

export async function connectDatabase() {
  if (!isMongoConfigured()) {
    lastDbError = 'MONGODB_URI is not configured in backend/.env';
    console.warn(`[MongoDB] ${lastDbError}`);
    return false;
  }

  try {
    await mongoose.connect(env.mongodbUri, {
      serverSelectionTimeoutMS: 8000,
    });
    lastDbError = null;
    console.log('[MongoDB] Connected to MongoDB Atlas successfully.');
    return true;
  } catch (error) {
    lastDbError = error.message;
    console.error('[MongoDB] Connection error:', error.message);
    return false;
  }
}

export function getDatabaseHealth() {
  const readyState = mongoose.connection.readyState; // 0=disconnected, 1=connected, 2=connecting, 3=disconnecting
  const stateMap = {
    0: 'disconnected',
    1: 'connected',
    2: 'connecting',
    3: 'disconnecting',
  };
  return {
    configured: isMongoConfigured(),
    connected: readyState === 1,
    state: stateMap[readyState] || 'unknown',
    error: readyState === 1 ? null : lastDbError,
  };
}
