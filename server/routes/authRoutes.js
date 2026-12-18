// authRoutes.js — everything under /api/auth.
import { Router } from 'express';
import { register, login, me } from '../controllers/authController.js';
import { requireAuth } from '../middleware/auth.js';

const router = Router();

router.post('/register', register);   // POST /api/auth/register
router.post('/login', login);         // POST /api/auth/login
router.get('/me', requireAuth, me);   // GET  /api/auth/me  (needs a token)

export default router;
