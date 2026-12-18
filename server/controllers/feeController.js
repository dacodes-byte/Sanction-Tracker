// feeController.js — what happens for each /api/fees request.
//
// Every handler is async and wrapped in try/catch. Any error goes to next(error),
// which sends it to the error-handling middleware (server/middleware/errorHandler.js).
//
// Validation reuses public/js/logic.js — the SAME rules the browser uses.
// Client-side checks are only for convenience; the server must check again.
//
// Activity 6 — who may do what:
//   - Anyone can read fees and payments (GET).
//   - requireAuth + requireOfficer (in feeRoutes.js) protect creating a fee.
//   - Changing a fee or its payments: only its owner → requireOwnFee() below, else 403.
import * as store from '../store.js';
import { FEE_CATEGORIES, validateFee, validatePayment } from '../../public/js/logic.js';
import { httpError, validateOr400, parseId } from '../httpError.js';

const MAX_LIMIT = 100;

// Query values arrive as text (or arrays if repeated, e.g. ?page=1&page=2)
const queryText = (value) => (typeof value === 'string' ? value.trim() : '');

// ?search=&category=&page=&limit=  →  clean values, or a 400 error
const parseListQuery = (query) => {
  const search = queryText(query.search);
  const category = queryText(query.category);
  const page = query.page === undefined ? 1 : Number(query.page);
  const limit = query.limit === undefined ? 20 : Number(query.limit);

  if (category && !FEE_CATEGORIES.includes(category)) {
    throw httpError(400, `Category must be one of: ${FEE_CATEGORIES.join(', ')}.`);
  }
  if (!Number.isInteger(page) || page < 1) throw httpError(400, 'Page must be a whole number above 0.');
  if (!Number.isInteger(limit) || limit < 1 || limit > MAX_LIMIT) {
    throw httpError(400, `Limit must be a whole number from 1 to ${MAX_LIMIT}.`);
  }
  return { search, category, page, limit };
};

// Find a fee or stop with 404
const requireFee = async (id) => {
  const fee = await store.findFee(id);
  if (!fee) throw httpError(404, 'Fee not found.');
  return fee;
};

// Find a fee (404) and check that the logged-in user created it (403).
// Order: 404 first, so "does not exist" is never reported as "not allowed".
export const requireOwnFee = async (id, user) => {
  const fee = await requireFee(id);
  if (fee.ownerId !== user.id) {
    throw httpError(403, 'Only the officer who posted this fee can change it or its payments.');
  }
  return fee;
};

// GET /api/fees → 200 { fees, total, page, limit }
// Each fee includes its payments, so the list page can show "x of y fully paid"
// with one request.
export const getFees = async (req, res, next) => {
  try {
    const query = parseListQuery(req.query);
    const { total, fees } = await store.listFees(query);

    // Promise.all waits for every fee's payments to be looked up
    const feesWithPayments = await Promise.all(
      fees.map(async (fee) => ({ ...fee, payments: await store.findPaymentsForFee(fee.id) })),
    );

    res.status(200).json({ fees: feesWithPayments, total, page: query.page, limit: query.limit });
  } catch (error) {
    next(error);
  }
};

// GET /api/fees/:id → 200 fee with payments | 400 bad id | 404
export const getFee = async (req, res, next) => {
  try {
    const fee = await requireFee(parseId(req.params.id, 'Fee id'));
    const payments = await store.findPaymentsForFee(fee.id);
    res.status(200).json({ ...fee, payments });
  } catch (error) {
    next(error);
  }
};

// POST /api/fees → 201 new fee | 400 | 401 | 403 not an officer
// The logged-in officer becomes the owner (never taken from the request body).
export const createFee = async (req, res, next) => {
  try {
    const data = validateOr400(validateFee, req.body);
    const fee = await store.createFee(data, req.user.id);
    res.status(201).json(fee); // 201 Created
  } catch (error) {
    next(error);
  }
};

// PUT /api/fees/:id → 200 updated fee | 400 | 401 | 403 not the owner | 404
export const updateFee = async (req, res, next) => {
  try {
    const id = parseId(req.params.id, 'Fee id');
    await requireOwnFee(id, req.user); // 404/403 before 400: no point checking data you may not save
    const data = validateOr400(validateFee, req.body);
    const fee = await store.updateFee(id, data);
    res.status(200).json(fee);
  } catch (error) {
    next(error);
  }
};

// DELETE /api/fees/:id → 204 (no body) | 400 | 401 | 403 | 404. Its payments are deleted too.
export const deleteFee = async (req, res, next) => {
  try {
    const fee = await requireOwnFee(parseId(req.params.id, 'Fee id'), req.user);
    await store.deleteFee(fee.id);
    res.status(204).end(); // 204 No Content
  } catch (error) {
    next(error);
  }
};

// POST /api/fees/:id/payments → 201 new payment | 400 | 401 | 403 not the owner | 404 | 409 OR used
export const createPayment = async (req, res, next) => {
  try {
    const fee = await requireOwnFee(parseId(req.params.id, 'Fee id'), req.user);
    const data = validateOr400(validatePayment, req.body);

    // An OR number can only be recorded once. 409 Conflict = valid data that clashes
    // with what is already stored.
    if (await store.findPaymentByOrNumber(data.orNumber)) {
      throw httpError(409, `OR number ${data.orNumber} is already recorded.`);
    }

    const payment = await store.createPayment(fee.id, data, req.user.id); // who recorded it
    res.status(201).json(payment);
  } catch (error) {
    next(error);
  }
};
