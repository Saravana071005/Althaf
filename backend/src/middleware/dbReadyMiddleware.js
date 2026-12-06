import { ensureDatabaseReady, getDatabaseHealth } from '../config/db.js';
import { seedInitialDatabase } from '../services/seedService.js';
import { sendError } from '../utils/apiResponse.js';

export async function requireDatabase(req, res, next) {
  try {
    await ensureDatabaseReady(seedInitialDatabase);
  } catch (error) {
    console.error('[DatabaseMiddleware] Error ensuring DB connection:', error.message);
  }

  const health = getDatabaseHealth();
  if (!health.connected) {
    return sendError(
      res,
      'MongoDB Atlas is not connected. Verify MONGODB_URI in backend environment variables.',
      503,
      health
    );
  }
  return next();
}
