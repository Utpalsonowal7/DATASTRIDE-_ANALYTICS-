import jwt from 'jsonwebtoken';
import type { RequestHandler } from 'express';
import { AUTH_COOKIE_NAME } from '../config/authCookie.js';
import { User } from '../models/user.model.js';
import { ApiError } from '../utils/apiError.js';

export const authenticate: RequestHandler = async (req, _res, next) => {
  const token = req.cookies?.[AUTH_COOKIE_NAME];
  if (!token) throw new ApiError(401, 'Authentication required');

  const secret = process.env.JWT_SECRET;
  if (!secret) throw new ApiError(500, 'JWT_SECRET is not configured');

  const payload = jwt.verify(token, secret);
  if (typeof payload === 'string' || typeof payload.sub !== 'string') {
    throw new ApiError(401, 'Invalid token payload');
  }

  const user = await User.findById(payload.sub);
  if (!user) throw new ApiError(401, 'User for this token no longer exists');
  req.user = user;
  next();
};
