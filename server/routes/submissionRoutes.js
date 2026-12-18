// submissionRoutes.js — everything under /api/submissions (reviewing online payments).
// Sending and listing submissions live under their fee (see feeRoutes.js).
import { Router } from 'express';
import { confirmSubmission, rejectSubmission } from '../controllers/submissionController.js';
import { requireAuth } from '../middleware/auth.js';

const router = Router();

// "Only the fee's owner" is checked in the controller (it needs the submission's fee first)
router.post('/:id/confirm', requireAuth, confirmSubmission); // POST /api/submissions/4/confirm
router.post('/:id/reject', requireAuth, rejectSubmission);   // POST /api/submissions/4/reject

export default router;
