// store.js — the server's data, kept IN MEMORY for Activity 5.
//
// Every function is async (returns a Promise) even though arrays are instant.
// That way the controllers already use `await`, and in Activity 6 we can swap this
// file for SQLite without changing them.
//
// The store does NOT validate. The controllers validate first (with logic.js),
// then call the store with clean data.
import { fees as sampleFees, payments as samplePayments } from './sampleData.js';

// Copies, so the sample arrays themselves never change
let fees = sampleFees.map((fee) => ({ ...fee }));
let payments = samplePayments.map((payment) => ({ ...payment }));

// Next id to hand out: one more than the biggest id so far
let nextFeeId = Math.max(0, ...fees.map((fee) => fee.id)) + 1;
let nextPaymentId = Math.max(0, ...payments.map((payment) => payment.id)) + 1;

// ---------- Fees ----------

// Filter by search text and category, then cut out one page.
// Returns { total, fees } — total counts ALL matches, not just this page.
export const listFees = async ({ search, category, page, limit }) => {
  const term = search.toLowerCase();
  const matches = fees.filter(
    (fee) =>
      (!category || fee.category === category) &&
      (!term || fee.title.toLowerCase().includes(term) || fee.description.toLowerCase().includes(term)),
  );
  const start = (page - 1) * limit;
  return { total: matches.length, fees: matches.slice(start, start + limit) };
};

export const findFee = async (id) => fees.find((fee) => fee.id === id) ?? null;

export const createFee = async (data) => {
  const fee = { id: nextFeeId++, ...data };
  fees.unshift(fee); // newest first
  return fee;
};

// Returns the updated fee, or null if there is no fee with this id
export const updateFee = async (id, data) => {
  const oldFee = fees.find((fee) => fee.id === id);
  if (!oldFee) return null;
  const newFee = { ...oldFee, ...data, id }; // id can never be changed
  fees = fees.map((fee) => (fee.id === id ? newFee : fee));
  return newFee;
};

// Returns true if deleted, false if not found. Also deletes the fee's payments.
export const deleteFee = async (id) => {
  if (!fees.some((fee) => fee.id === id)) return false;
  fees = fees.filter((fee) => fee.id !== id);
  payments = payments.filter((payment) => payment.feeId !== id);
  return true;
};

// ---------- Payments ----------

export const findPaymentsForFee = async (feeId) => payments.filter((payment) => payment.feeId === feeId);

// OR numbers are compared without caring about upper/lower case ("or-1" = "OR-1")
export const findPaymentByOrNumber = async (orNumber) =>
  payments.find((payment) => payment.orNumber.toLowerCase() === orNumber.toLowerCase()) ?? null;

export const createPayment = async (feeId, data) => {
  const payment = { id: nextPaymentId++, feeId, ...data };
  payments.push(payment);
  return payment;
};

// Returns true if deleted, false if not found
export const deletePayment = async (id) => {
  if (!payments.some((payment) => payment.id === id)) return false;
  payments = payments.filter((payment) => payment.id !== id);
  return true;
};
