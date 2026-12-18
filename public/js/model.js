// model.js — application STATE and all DATA ACCESS.
//
// Rules for this file (MVC):
//   - It never touches the DOM (no document, no querySelector).
//   - Views never import it. Only controller.js does.
//   - Activity 5: the data lives on the server. This file is the ONLY place that
//     talks to the REST API (with fetch). The state below is a copy of what the
//     server sent, so the views can be drawn without asking the server again.
//   - Activity 6: it also keeps the login. The token is saved in localStorage and sent
//     with every request; the server decides what the user may do.
import { API_URL, TOKEN_KEY } from './config.js';
import {
  validateFee,
  validatePayment,
  validateRegistration,
  validateLogin,
  validateSubmission,
  validateConfirmation,
  validateRejection,
} from './logic.js';

// What the page currently knows. NOT exported: other files use the functions below.
const state = {
  fees: [],
  payments: [],
  user: null, // the logged-in user { id, name, email, role, orgName }, or null
  submissions: [], // online payments for the open fee (owner: all of them; member: their own)
};

// ---------- Login token ----------
// localStorage can be blocked by the browser; then the user simply stays logged out.

const getToken = () => {
  try {
    return localStorage.getItem(TOKEN_KEY);
  } catch {
    return null;
  }
};

const saveLogin = ({ token, user }) => {
  localStorage.setItem(TOKEN_KEY, token);
  state.user = user;
};

const clearLogin = () => {
  try {
    localStorage.removeItem(TOKEN_KEY);
  } catch {
    // nothing saved, nothing to remove
  }
  state.user = null;
};

// ---------- Talking to the server ----------

// One place for every API call. Returns the parsed JSON, or null for 204 No Content.
// Throws an Error whose message can be shown to the user as it is.
const request = async (path, options = {}) => {
  const headers = { 'Content-Type': 'application/json' };
  const token = getToken();
  // "Bearer <token>" is the standard way to send a JWT; the server's requireAuth reads it
  if (token) headers.Authorization = `Bearer ${token}`;

  let response;
  try {
    response = await fetch(`${API_URL}${path}`, { ...options, headers });
  } catch {
    // fetch itself only fails when the server cannot be reached at all
    throw new Error('Cannot reach the server. Check that it is running (npm start).');
  }

  if (response.status === 204) return null;

  // Every error from our server looks like { "error": "message" }
  const body = await response.json().catch(() => null);

  // 401 with a token = the token expired or is no longer valid: forget it
  if (response.status === 401 && token) clearLogin();

  if (!response.ok) throw new Error(body?.error ?? `The server answered with error ${response.status}.`);
  return body;
};

// URL ids are text ("3") but the server sends numbers (3), so compare them as text
const sameId = (a, b) => String(a) === String(b);

// ---------- Account ----------

// Called once when a page opens: "is someone logged in?" Never throws — if the
// server cannot be reached, the page just treats the user as logged out.
export const loadCurrentUser = async () => {
  if (!getToken()) {
    state.user = null;
    return;
  }
  try {
    state.user = await request('/auth/me');
  } catch {
    state.user = null;
  }
};

export const getCurrentUser = () => state.user;

// May the logged-in user change this fee? Used only to SHOW or HIDE buttons —
// the server checks again and answers 403 if not.
export const canChangeFee = (fee) => Boolean(state.user && fee && state.user.id === fee.ownerId);

export const login = async (data) => {
  saveLogin(await request('/auth/login', { method: 'POST', body: JSON.stringify(validateLogin(data)) }));
  return state.user;
};

// validateRegistration keeps only the fields the server needs (not confirmPassword)
export const register = async (data) => {
  saveLogin(await request('/auth/register', { method: 'POST', body: JSON.stringify(validateRegistration(data)) }));
  return state.user;
};

// A JWT is not stored on the server, so logging out = forgetting the token
export const logout = () => clearLogin();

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

// ---------- Online payment submissions ----------
// A submission is what a member SAYS they paid by GCash, Maya or bank. It is not a payment
// until the fee's owner confirms it (then the server records a normal payment).

// Needs a login: the owner gets every submission, anyone else only their own
export const loadSubmissions = async (feeId) => {
  state.submissions = state.user ? await request(`/fees/${encodeURIComponent(feeId)}/submissions`) : [];
};

export const getSubmissions = () => state.submissions;

const replaceSubmission = (submission) => {
  state.submissions = state.submissions.map((old) => (sameId(old.id, submission.id) ? submission : old));
};

// The fee is needed to check that amount = fee amount × quantity.
// 409 if the reference number was already submitted — the server's message is shown
export const submitOnlinePayment = async (feeId, data) => {
  const submission = await request(`/fees/${encodeURIComponent(feeId)}/submissions`, {
    method: 'POST',
    body: JSON.stringify(validateSubmission(data, getFee(feeId))),
  });
  state.submissions = [submission, ...state.submissions];
  return submission;
};

// Confirm: the server answers with the updated submission AND the new payment
export const confirmSubmission = async (id, data) => {
  const { submission, payment } = await request(`/submissions/${encodeURIComponent(id)}/confirm`, {
    method: 'POST',
    body: JSON.stringify(validateConfirmation(data)),
  });
  replaceSubmission(submission);
  state.payments = [...state.payments, payment];
  return { submission, payment };
};

export const rejectSubmission = async (id, data) => {
  const submission = await request(`/submissions/${encodeURIComponent(id)}/reject`, {
    method: 'POST',
    body: JSON.stringify(validateRejection(data)),
  });
  replaceSubmission(submission);
  return submission;
};
