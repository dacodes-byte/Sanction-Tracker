// feeRoutes.js — URL + method → controller function, for everything under /api/fees.
// server.js mounts this router at /api/fees, so '/' here means /api/fees.
import { Router } from 'express';
import {
  getFees,
  getFee,
  createFee,
  updateFee,
  deleteFee,
  createPayment,
} from '../controllers/feeController.js';
import { getSubmissions, createSubmission } from '../controllers/submissionController.js';
import { requireAuth, requireOfficer } from '../middleware/auth.js';

const router = Router();

// Middleware listed before the controller runs first, left to right.
// requireAuth → 401 without a valid token; requireOfficer → 403 for members.
// "Only the owner" is checked inside the controllers (they need the fee first).
router.get('/', getFees);                                          // GET    /api/fees        (anyone)
router.post('/', requireAuth, requireOfficer, createFee);          // POST   /api/fees        (officers)
router.get('/:id', getFee);                                        // GET    /api/fees/3      (anyone)
router.put('/:id', requireAuth, updateFee);                        // PUT    /api/fees/3      (owner)
router.delete('/:id', requireAuth, deleteFee);                     // DELETE /api/fees/3      (owner)
router.post('/:id/payments', requireAuth, createPayment);          // POST   /api/fees/3/payments (owner)
router.get('/:id/submissions', requireAuth, getSubmissions);       // GET    /api/fees/3/submissions (owner: all; others: their own)
router.post('/:id/submissions', requireAuth, createSubmission);    // POST   /api/fees/3/submissions (members)

export default router;
