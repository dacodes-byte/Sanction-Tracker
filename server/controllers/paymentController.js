// paymentController.js — what happens for each /api/payments request.
import * as store from '../store.js';
import { httpError, parseId } from '../httpError.js';
import { requireOwnFee } from './feeController.js';

// DELETE /api/payments/:id → 204 | 400 bad id | 401 | 403 not the fee's owner | 404
export const deletePayment = async (req, res, next) => {
  try {
    const payment = await store.findPayment(parseId(req.params.id, 'Payment id'));
    if (!payment) throw httpError(404, 'Payment not found.');

    // A payment belongs to a fee; only that fee's owner may delete its payments
    await requireOwnFee(payment.feeId, req.user);

    await store.deletePayment(payment.id);
    res.status(204).end();
  } catch (error) {
    next(error);
  }
};
