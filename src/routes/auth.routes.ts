import { Router } from 'express';
import { getCurrentUser, login, logout } from '../controllers/auth.controller.js';
import { authenticate } from '../middleware/auth.middleware.js';
import { validateBody } from '../utils/validation.js';
import { loginSchema } from '../validations/auth.validation.js';

const router = Router();
router.post('/login', validateBody(loginSchema), login);
router.get('/me', authenticate, getCurrentUser);
router.post('/logout', logout);

export default router;
