import mongoose from 'mongoose';
import { env, isMongoConfigured } from './env.js';

const cached =
  globalThis.__altafMongo ||
  (globalThis.__altafMongo = {
    promise: null,
    seededPromise: null,
    lastDbError: null,
  });

export async function connectDatabase() {
  if (mongoose.connection.readyState === 1) {
    cached.lastDbError = null;
    return true;
  }

  if (!isMongoConfigured()) {
    cached.lastDbError = 'MONGODB_URI is not configured in backend environment variables';
    console.warn(`[MongoDB] ${cached.lastDbError}`);
    return false;
  }

  if (!cached.promise) {
    cached.promise = mongoose
      .connect(env.mongodbUri, {
        serverSelectionTimeoutMS: 8000,
      })
      .then(() => {
        cached.lastDbError = null;
        console.log('[MongoDB] Connected to MongoDB Atlas successfully.');
        return true;
      })
      .catch((error) => {
        cached.promise = null;
        cached.lastDbError = error.message;
        console.error('[MongoDB] Connection error:', error.message);
        return false;
      });
  }

  return cached.promise;
}

export async function ensureDatabaseReady(seedFn) {
  const connected = await connectDatabase();
  if (!connected) return false;

  if (typeof seedFn === 'function' && !cached.seededPromise) {
    cached.seededPromise = seedFn().catch((seedErr) => {
      cached.seededPromise = null;
      console.error('[Seed] Initial seed failed:', seedErr.message);
    });
  }

  if (cached.seededPromise) {
    await cached.seededPromise;
  }

  return true;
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
    error: readyState === 1 ? null : cached.lastDbError,
  };
}
