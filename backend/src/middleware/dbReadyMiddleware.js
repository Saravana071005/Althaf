import { getDatabaseHealth } from '../config/db.js';
import { sendError } from '../utils/apiResponse.js';

export function requireDatabase(req, res, next) {
  const health = getDatabaseHealth();
  if (!health.connected) {
    return sendError(
      res,
      'MongoDB Atlas is not connected. Verify MONGODB_URI in backend/.env and restart the backend.',
      503,
      health
    );
  }
  return next();
}
