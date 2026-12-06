import jwt from 'jsonwebtoken';
import { env } from '../config/env.js';
import { User } from '../models/User.js';
import { sendError } from '../utils/apiResponse.js';

export async function requireAuth(req, res, next) {
  try {
    const authHeader = req.headers.authorization || '';
    if (!authHeader.startsWith('Bearer ')) {
      return sendError(res, 'Authentication token required.', 401);
    }

    const token = authHeader.slice(7).trim();
    const decoded = jwt.verify(token, env.jwtSecret);
    const user = await User.findById(decoded.sub).select('-passwordHash');
    if (!user) {
      return sendError(res, 'Authenticated admin account no longer exists.', 401);
    }

    req.user = user;
    return next();
  } catch (error) {
    return sendError(res, 'Invalid or expired authentication session.', 401);
  }
}

export function requireAdminRole(req, res, next) {
  if (!req.user || !['OWNER', 'CHEF', 'STAFF'].includes(req.user.role)) {
    return sendError(res, 'Forbidden: insufficient permissions.', 403);
  }
  return next();
}
