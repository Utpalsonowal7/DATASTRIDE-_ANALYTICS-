import { Router } from 'express';
import { listUsersForSharing } from '../controllers/user.controller.js';
import { authenticate } from '../middleware/auth.middleware.js';

const router = Router();
router.get('/directory', authenticate, listUsersForSharing);

export default router;
