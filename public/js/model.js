// model.js — application STATE and all DATA ACCESS.
//
// Rules for this file (MVC):
//   - It never touches the DOM (no document, no querySelector).
//   - Views never import it. Only controller.js does.
//   - Activity 5: the data lives on the server. This file is the ONLY place that
//     talks to the REST API (with fetch). The state below is a copy of what the
//     server sent, so the views can be drawn without asking the server again.
import { API_URL } from './config.js';
import { validateFee, validatePayment } from './logic.js';

// What the page currently knows. NOT exported: other files use the functions below.
const state = {
  fees: [],
  payments: [],
};

// ---------- Talking to the server ----------

// One place for every API call. Returns the parsed JSON, or null for 204 No Content.
// Throws an Error whose message can be shown to the user as it is.
const request = async (path, options = {}) => {
  let response;
  try {
    response = await fetch(`${API_URL}${path}`, {
      headers: { 'Content-Type': 'application/json' },
      ...options,
    });
  } catch {
    // fetch itself only fails when the server cannot be reached at all
    throw new Error('Cannot reach the server. Check that it is running (npm start).');
  }

  if (response.status === 204) return null;

  // Every error from our server looks like { "error": "message" }
  const body = await response.json().catch(() => null);
  if (!response.ok) throw new Error(body?.error ?? `The server answered with error ${response.status}.`);
  return body;
};

// URL ids are text ("3") but the server sends numbers (3), so compare them as text
const sameId = (a, b) => String(a) === String(b);

// ---------- Loading ----------

// Home page: every fee, each with its payments (the server includes them).
// limit=100 is the most the API allows in one page.
export const loadFees = async () => {
  const { fees } = await request('/fees?limit=100');
  // Split { ...fee, payments: [...] } into the two lists the rest of the app uses
  state.fees = fees.map(({ payments, ...fee }) => fee);
  state.payments = fees.flatMap((fee) => fee.payments);
};

// Fee page and edit form: one fee and its payments. A 404 becomes an Error here.
export const loadFee = async (id) => {
  const { payments, ...fee } = await request(`/fees/${encodeURIComponent(id)}`);
  state.fees = [fee];
  state.payments = payments;
};

// ---------- Reading (from what was loaded) ----------

export const getFees = () => state.fees;

export const getFee = (id) => state.fees.find((fee) => sameId(fee.id, id));

export const getPaymentsForFee = (feeId) => state.payments.filter((payment) => sameId(payment.feeId, feeId));

// ---------- Fees ----------
// Each change: check the data here first (fast answer, no network), then send it.
// The server checks everything again, because browser checks can be skipped.

export const addFee = async (data) => {
  const fee = await request('/fees', { method: 'POST', body: JSON.stringify(validateFee(data)) });
  state.fees = [fee, ...state.fees];
  return fee;
};

export const updateFee = async (id, data) => {
  const fee = await request(`/fees/${encodeURIComponent(id)}`, {
    method: 'PUT',
    body: JSON.stringify(validateFee(data)),
  });
  state.fees = state.fees.map((oldFee) => (sameId(oldFee.id, id) ? fee : oldFee));
  return fee;
};

// The server also deletes the fee's payments
export const deleteFee = async (id) => {
  await request(`/fees/${encodeURIComponent(id)}`, { method: 'DELETE' });
  state.fees = state.fees.filter((fee) => !sameId(fee.id, id));
  state.payments = state.payments.filter((payment) => !sameId(payment.feeId, id));
};

// ---------- Payments ----------

// The server rejects an OR number that was already used (409) — its message is shown
export const addPayment = async (feeId, data) => {
  const payment = await request(`/fees/${encodeURIComponent(feeId)}/payments`, {
    method: 'POST',
    body: JSON.stringify(validatePayment(data)),
  });
  state.payments = [...state.payments, payment];
  return payment;
};

export const deletePayment = async (id) => {
  await request(`/payments/${encodeURIComponent(id)}`, { method: 'DELETE' });
  state.payments = state.payments.filter((payment) => !sameId(payment.id, id));
};
