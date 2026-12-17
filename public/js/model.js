// model.js — application STATE and all DATA ACCESS.
//
// Rules for this file (MVC):
//   - It never touches the DOM (no document, no querySelector).
//   - Views never import it. Only controller.js does.
//   - Every change goes through a function here, which validates it (logic.js),
//     saves it to localStorage, and only then updates the state.
import { fees as sampleFees, payments as samplePayments } from './data.js';
import { STORAGE_KEY } from './config.js';
import { validateFee, validatePayment } from './logic.js';

// The single source of truth while the page is open.
// NOT exported: other files read data only through the functions below.
const state = {
  fees: [],
  payments: [],
};

// ---------- Saving and loading ----------

// Save FIRST, change state SECOND. If saving fails (storage full or turned off),
// it throws before the state is touched, so the screen never shows unsaved data.
const save = (fees, payments) => {
  try {
    localStorage.setItem(STORAGE_KEY, JSON.stringify({ fees, payments }));
  } catch {
    throw new Error('Could not save. Your browser storage may be full or turned off.');
  }
  state.fees = fees;
  state.payments = payments;
};

// Read saved data. First visit (or unreadable data) → start from a copy of the sample data.
export const loadState = () => {
  try {
    const saved = JSON.parse(localStorage.getItem(STORAGE_KEY)); // null on first visit
    if (saved && Array.isArray(saved.fees) && Array.isArray(saved.payments)) {
      state.fees = saved.fees;
      state.payments = saved.payments;
      return;
    }
  } catch {
    // Broken JSON or storage blocked: fall through and use the sample data
  }
  // { ...fee } makes a copy, so changing state never changes the sample arrays
  state.fees = sampleFees.map((fee) => ({ ...fee }));
  state.payments = samplePayments.map((payment) => ({ ...payment }));
};

// A short unique id, e.g. "fee-lq2x9k3a7f". Time part + random part.
const makeId = (prefix) =>
  `${prefix}-${Date.now().toString(36)}${Math.random().toString(36).slice(2, 6)}`;

// ---------- Reading ----------

export const getFees = () => state.fees;

export const getFee = (id) => state.fees.find((fee) => fee.id === id);

export const getPaymentsForFee = (feeId) => state.payments.filter((payment) => payment.feeId === feeId);

const requireFee = (id) => {
  const fee = getFee(id);
  if (!fee) throw new Error('Fee not found. It may have been deleted.');
  return fee;
};

// ---------- Fees ----------

export const addFee = (data) => {
  const fee = { id: makeId('fee'), ...validateFee(data) }; // validateFee throws if invalid
  save([fee, ...state.fees], state.payments); // newest first on the list
  return fee;
};

export const updateFee = (id, data) => {
  const oldFee = requireFee(id);
  const newFee = { ...oldFee, ...validateFee(data) }; // keep the id, replace the details
  save(state.fees.map((fee) => (fee.id === id ? newFee : fee)), state.payments);
  return newFee;
};

// Deleting a fee also deletes its payments (one fee has many payments)
export const deleteFee = (id) => {
  requireFee(id);
  save(
    state.fees.filter((fee) => fee.id !== id),
    state.payments.filter((payment) => payment.feeId !== id),
  );
};

// ---------- Payments ----------

export const addPayment = (feeId, data) => {
  requireFee(feeId);
  const clean = validatePayment(data); // throws if invalid

  // An official receipt number can only be used once — this is what settles disputes
  const orTaken = state.payments.some(
    ({ orNumber }) => orNumber.toLowerCase() === clean.orNumber.toLowerCase(),
  );
  if (orTaken) throw new Error(`OR number ${clean.orNumber} is already recorded.`);

  const payment = { id: makeId('pay'), feeId, ...clean };
  save(state.fees, [...state.payments, payment]);
  return payment;
};

export const deletePayment = (id) => {
  if (!state.payments.some((payment) => payment.id === id)) {
    throw new Error('Payment not found. It may have been deleted.');
  }
  save(state.fees, state.payments.filter((payment) => payment.id !== id));
};
