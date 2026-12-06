import bcrypt from 'bcryptjs';
import jwt from 'jsonwebtoken';
import { User } from '../models/User.js';
import { env } from '../config/env.js';
import { asyncHandler, sendError, sendSuccess } from '../utils/apiResponse.js';

export const login = asyncHandler(async (req, res) => {
  const { adminId, password } = req.body || {};
  if (!adminId || !password) {
    return sendError(res, 'Admin ID and password are required.', 400);
  }

  const user = await User.findOne({ adminId: String(adminId).trim() });
  if (!user) {
    return sendError(res, 'Invalid Admin ID or password.', 401);
  }

  const validPassword = await bcrypt.compare(String(password), user.passwordHash);
  if (!validPassword) {
    return sendError(res, 'Invalid Admin ID or password.', 401);
  }

  const token = jwt.sign(
    { sub: user._id.toString(), adminId: user.adminId, role: user.role },
    env.jwtSecret,
    { expiresIn: env.jwtExpiresIn }
  );

  return sendSuccess(
    res,
    {
      token,
      user: {
        id: user._id,
        adminId: user.adminId,
        name: user.name,
        role: user.role,
      },
    },
    'Signed in successfully.'
  );
});

export const logout = asyncHandler(async (req, res) => {
  return sendSuccess(res, { loggedOut: true }, 'Logged out successfully.');
});

export const getCurrentUser = asyncHandler(async (req, res) => {
  return sendSuccess(res, { user: req.user }, 'Authenticated user profile.');
});
