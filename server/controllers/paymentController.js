// paymentController.js — what happens for each /api/payments request.
import * as store from '../store.js';
import { httpError, parseId } from '../httpError.js';

// DELETE /api/payments/:id → 204 | 400 bad id | 404
export const deletePayment = async (req, res, next) => {
  try {
    const deleted = await store.deletePayment(parseId(req.params.id, 'Payment id'));
    if (!deleted) throw httpError(404, 'Payment not found.');
    res.status(204).end();
  } catch (error) {
    next(error);
  }
};
