import { Router } from 'express';
import { firebaseLogin, refreshAccessToken, getMe, updateProfile } from '../controllers/auth.controller.js';
import { authenticate } from '../middleware/auth.middleware.js';
import { authLimiter } from '../middleware/rateLimit.middleware.js';

const router = Router();

router.post('/firebase-login', authLimiter, firebaseLogin);
router.post('/refresh', authLimiter, refreshAccessToken);
router.get('/me', authenticate, getMe);
router.patch('/me', authenticate, updateProfile);

export default router;

