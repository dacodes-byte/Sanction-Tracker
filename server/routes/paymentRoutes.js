// paymentRoutes.js — everything under /api/payments.
// Creating a payment lives under its fee (POST /api/fees/:id/payments, see feeRoutes.js);
// deleting only needs the payment's own id.
import { Router } from 'express';
import { deletePayment } from '../controllers/paymentController.js';

const router = Router();

router.delete('/:id', deletePayment); // DELETE /api/payments/7

export default router;
