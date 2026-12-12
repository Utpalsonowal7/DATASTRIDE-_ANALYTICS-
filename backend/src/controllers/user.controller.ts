import type { RequestHandler } from 'express';
import { User } from '../models/user.model.js';
import { ApiResponse } from '../utils/apiResponse.js';

export const listUsersForSharing: RequestHandler = async (_req, res) => {
  const users = await User.find().select('name username email role').sort({ name: 1 });
  res.json(new ApiResponse(200, users.map((user) => ({
    id: user.id,
    name: user.name,
    username: user.username,
    email: user.email,
    role: user.role,
  })), 'Users fetched'));
};
