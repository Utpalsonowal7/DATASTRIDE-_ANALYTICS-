import jwt from 'jsonwebtoken';
import type { RequestHandler } from 'express';
import { AUTH_COOKIE_NAME, authCookieOptions } from '../config/authCookie.js';
import { User } from '../models/user.model.js';
import type { UserDocument } from '../models/user.model.js';
import { ApiError } from '../utils/apiError.js';
import { ApiResponse } from '../utils/apiResponse.js';
import type { LoginInput } from '../validations/auth.validation.js';

function createToken(userId: string, role: string): string {
  const secret = process.env.JWT_SECRET;
  if (!secret) throw new ApiError(500, 'JWT_SECRET is not configured');
  const expiresIn = process.env.JWT_EXPIRES_IN || '1d';
  return jwt.sign({ sub: userId, role }, secret, {
    expiresIn: expiresIn as jwt.SignOptions['expiresIn'],
  });
}

function publicUser(user: UserDocument) {
  return {
    id: user.id,
    name: user.name,
    username: user.username,
    email: user.email,
    role: user.role,
    createdAt: user.createdAt,
    updatedAt: user.updatedAt,
  };
}

export const login: RequestHandler = async (req, res) => {
  const { email, password } = req.body as LoginInput;
  const user = await User.findOne({ email }).select('+password');
  if (!user || !(await user.comparePassword(password))) {
    throw new ApiError(401, 'Invalid email or password');
  }

  const token = createToken(user.id, user.role);
  res.cookie(AUTH_COOKIE_NAME, token, {
    ...authCookieOptions(),
    maxAge: 24 * 60 * 60 * 1000,
  });
  res.json(new ApiResponse(200, { user: publicUser(user) }, 'Signed in'));
};

export const getCurrentUser: RequestHandler = (req, res) => {
  res.json(new ApiResponse(200, publicUser(req.user!), 'Current user fetched'));
};

export const logout: RequestHandler = (_req, res) => {
  res.clearCookie(AUTH_COOKIE_NAME, authCookieOptions());
  res.json(new ApiResponse(200, null, 'Signed out'));
};
