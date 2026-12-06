import { connectDatabase, getDatabaseHealth } from '../config/db.js';
import { env, isCloudinaryConfigured } from '../config/env.js';
import { sendSuccess } from '../utils/apiResponse.js';

export async function getHealth(req, res) {
  try {
    await connectDatabase();
  } catch (error) {
    console.error('[Health] Database check failed:', error.message);
  }

  const db = getDatabaseHealth();
  return sendSuccess(
    res,
    {
      service: 'altaf-food-court-backend',
      status: db.connected ? 'healthy' : 'degraded',
      runtime: process.env.VERCEL ? 'vercel-serverless' : 'node-server',
      realtimeMode: process.env.VERCEL ? 'http-polling' : 'socket.io',
      dbConnected: db.connected,
      dbState: db.state,
      dbConfigured: db.configured,
      dbError: db.error,
      cloudinaryConfigured: isCloudinaryConfigured(),
      corsConfiguredOrigins: env.allowedOrigins.length,
      uptimeSeconds: Math.round(process.uptime()),
      timestamp: new Date().toISOString(),
    },
    db.connected ? 'Backend & MongoDB Atlas healthy.' : 'Backend running; MongoDB Atlas not connected.'
  );
}
