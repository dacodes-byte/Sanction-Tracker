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

const router = Router();

router.get('/', getFees);                  // GET    /api/fees
router.post('/', createFee);               // POST   /api/fees
router.get('/:id', getFee);                // GET    /api/fees/3
router.put('/:id', updateFee);             // PUT    /api/fees/3
router.delete('/:id', deleteFee);          // DELETE /api/fees/3
router.post('/:id/payments', createPayment); // POST /api/fees/3/payments

export default router;
