// logic.js — the business rules of Sanction Tracker.
//
// PURE functions only: they get values in and return values out.
// No DOM, no fetch, no localStorage, no "new Date()" inside — the caller passes `today`.
// That makes them easy to test and lets the server reuse the same rules later.
//
// Every function checks its inputs and THROWS an Error with a clear message when
// something is wrong. The controller (directly, or through model.js) calls them inside
// try/catch and shows error.message in a view.

import { formatPeso } from './format.js'; // pure Intl formatting (no DOM), used in error messages

export const FEE_CATEGORIES = ['Membership Due', 'Event Fee', 'Uniform', 'Sanction', 'Other'];
export const STUDENT_ID_PATTERN = /^\d{4}-\d{4}$/; // e.g. 2024-0123 (year, dash, 4 digits)
export const EMAIL_PATTERN = /^[^\s@]+@[^\s@]+\.[^\s@]+$/; // something@something.something
export const USER_ROLES = ['officer', 'member'];
export const MIN_PASSWORD_LENGTH = 8;

// Online payments (manual verification only — the app never moves money).
// Each method has its own account-details field on a fee.
export const PAYMENT_METHODS = ['GCash', 'Maya', 'Bank transfer'];
export const ACCOUNT_FIELDS = { GCash: 'gcashAccount', Maya: 'mayaAccount', 'Bank transfer': 'bankAccount' };
export const SUBMISSION_STATUSES = ['Pending', 'Confirmed', 'Rejected'];

// Item fees (uniforms and merch, which use the "Other" category) may let a student buy more
// than one. Membership dues, event fees and sanctions are always quantity 1.
export const QUANTITY_CATEGORIES = ['Uniform', 'Other'];
export const MAX_QUANTITY = 20;

// A fee is "Due soon" from this many days before its due date
export const DUE_SOON_DAYS = 7;

const DATE_PATTERN = /^\d{4}-\d{2}-\d{2}$/;      // e.g. 2026-09-30
const MS_PER_DAY = 24 * 60 * 60 * 1000;

// ===================== Small private helpers =====================

// Money is rounded to centavos so 0.1 + 0.2 shows as 0.30, not 0.30000000000000004
const roundMoney = (amount) => Math.round(amount * 100) / 100;

const requirePositive = (value, label) => {
  if (typeof value !== 'number' || !Number.isFinite(value) || value <= 0) {
    throw new Error(`${label} must be a number greater than 0.`);
  }
};

const requireNonNegative = (value, label) => {
  if (typeof value !== 'number' || !Number.isFinite(value) || value < 0) {
    throw new Error(`${label} must be a number that is 0 or more.`);
  }
};

const requireList = (value, label) => {
  if (!Array.isArray(value)) throw new Error(`${label} must be a list.`);
};

// Turns a date into a whole "day number" so we can subtract days safely.
// Accepts a "YYYY-MM-DD" string or a Date object (for `today`).
const toDayNumber = (value, label) => {
  if (value instanceof Date) {
    if (Number.isNaN(value.getTime())) throw new Error(`${label} is not a valid date.`);
    return Date.UTC(value.getFullYear(), value.getMonth(), value.getDate()) / MS_PER_DAY;
  }

  if (typeof value !== 'string' || !DATE_PATTERN.test(value)) {
    throw new Error(`${label} must be a date like 2026-09-30.`);
  }

  const [year, month, day] = value.split('-').map(Number);
  const time = Date.UTC(year, month - 1, day);
  // Date.UTC quietly "rolls over" impossible dates (Feb 30 → Mar 2), so check it stayed the same
  const check = new Date(time);
  if (check.getUTCMonth() !== month - 1 || check.getUTCDate() !== day) {
    throw new Error(`${label} is not a real calendar date.`);
  }
  return time / MS_PER_DAY;
};

// Adds up amountPaid of a list of payments (each must be > 0)
const sumPayments = (payments) =>
  payments.reduce((sum, payment, index) => {
    requirePositive(payment?.amountPaid, `Payment #${index + 1} amount`);
    return sum + payment.amountPaid;
  }, 0);

// The most recent paidDate in a list ("YYYY-MM-DD" strings compare correctly as text)
const latestPaidDate = (payments) =>
  payments.reduce((latest, { paidDate }) => {
    toDayNumber(paidDate, 'Paid date');
    return paidDate > latest ? paidDate : latest;
  }, payments[0].paidDate);

const checkFee = (fee) => {
  if (!fee || typeof fee !== 'object') throw new Error('Fee is missing.');
  requirePositive(fee.amount, 'Fee amount');
};

// Form values arrive as text: '' means "nothing typed"
const cleanText = (value) => (typeof value === 'string' ? value.trim() : '');
const toNumber = (value) => (value === '' || value === null || value === undefined ? NaN : Number(value));
// For optional number fields: nothing typed → 0
const optionalNumber = (value) => (String(value ?? '').trim() === '' ? 0 : Number(value));

// ===================== Business rules =====================

/**
 * Remaining balance after payments. Never below 0 (overpayment is not "negative debt").
 * computeBalance(150, [{ amountPaid: 100 }]) → 50
 */
export const computeBalance = (amountDue, payments) => {
  requirePositive(amountDue, 'Amount due');
  requireList(payments, 'Payments');
  return Math.max(0, roundMoney(amountDue - sumPayments(payments)));
};

/**
 * Late penalty in PHP: days late × rate per day, but not more than the cap (0 = no cap).
 * computePenalty('2026-11-15', '2026-11-20', 5, 50) → 25
 */
export const computePenalty = (dueDate, paidDate, ratePerDay, cap = 0) => {
  const dueDay = toDayNumber(dueDate, 'Due date');
  const paidDay = toDayNumber(paidDate, 'Paid date');
  requireNonNegative(ratePerDay, 'Penalty per day');
  requireNonNegative(cap, 'Penalty cap');

  const daysLate = Math.max(0, paidDay - dueDay); // paid early or on time → 0 days late
  const penalty = daysLate * ratePerDay;
  return roundMoney(cap > 0 ? Math.min(penalty, cap) : penalty);
};

/**
 * "Paid" | "Partial" | "Unpaid" | "Overdue"
 * Order matters: fully paid wins; otherwise past the due date is Overdue
 * (even if partly paid); otherwise Partial if something was paid; else Unpaid.
 */
export const getPaymentStatus = (amountDue, totalPaid, dueDate, today) => {
  requirePositive(amountDue, 'Amount due');
  requireNonNegative(totalPaid, 'Total paid');
  const isPastDue = toDayNumber(today, 'Today') > toDayNumber(dueDate, 'Due date');

  if (roundMoney(totalPaid) >= roundMoney(amountDue)) return 'Paid';
  if (isPastDue) return 'Overdue';
  if (totalPaid > 0) return 'Partial';
  return 'Unpaid';
};

/**
 * Days from today until the due date: 3 = in 3 days, 0 = today, -5 = five days ago.
 */
export const daysUntilDue = (dueDate, today) => toDayNumber(dueDate, 'Due date') - toDayNumber(today, 'Today');

/**
 * A FEE's status by its due date: "Open" | "Due soon" | "Past due".
 * (Not "Overdue": that word is for a STUDENT who still owes. The app does not know how many
 * students must pay a fee, so a fee past its due date may already be fully paid.)
 */
export const getFeeDueStatus = (dueDate, today) => {
  const days = daysUntilDue(dueDate, today);
  if (days < 0) return 'Past due';
  if (days <= DUE_SOON_DAYS) return 'Due soon';
  return 'Open';
};

/**
 * Numbers for the home page summary cards.
 * Returns { total, dueSoon, pastDue, mine } — mine = fees posted by this user (0 when userId is null).
 */
export const summarizeFees = (fees, today, userId = null) => {
  requireList(fees, 'Fees');
  const statuses = fees.map((fee) => getFeeDueStatus(fee.dueDate, today));
  return {
    total: fees.length,
    dueSoon: statuses.filter((status) => status === 'Due soon').length,
    pastDue: statuses.filter((status) => status === 'Past due').length,
    mine: userId === null ? 0 : fees.filter((fee) => fee.ownerId === userId).length,
  };
};

/**
 * Groups payments by student ID: { '2024-0123': [payment, payment], ... }
 * (A student may pay a fee in parts.)
 */
export const groupByStudent = (payments) => {
  requireList(payments, 'Payments');
  const groups = {};
  payments.forEach((payment) => {
    const { studentId } = payment;
    if (!STUDENT_ID_PATTERN.test(studentId ?? '')) {
      throw new Error(`Student ID "${studentId}" must look like 2024-0123.`);
    }
    if (!groups[studentId]) groups[studentId] = [];
    groups[studentId].push(payment);
  });
  return groups;
};

/**
 * Everything about ONE student for ONE fee: { totalPaid, penalty, amountDue, balance, status }
 * The late penalty runs until the student finished paying the fee amount;
 * if they have not finished yet, it keeps running until today.
 */
export const summarizeStudent = (fee, studentPayments, today) => {
  checkFee(fee);
  requireList(studentPayments, 'Payments');

  const totalPaid = roundMoney(sumPayments(studentPayments));
  const penaltyUntil = totalPaid >= fee.amount ? latestPaidDate(studentPayments) : today;
  const penalty = computePenalty(fee.dueDate, penaltyUntil, fee.penaltyPerDay ?? 0, fee.penaltyCap ?? 0);
  const amountDue = roundMoney(fee.amount + penalty);

  return {
    totalPaid,
    penalty,
    amountDue,
    balance: computeBalance(amountDue, studentPayments),
    status: getPaymentStatus(amountDue, totalPaid, fee.dueDate, today),
  };
};

/**
 * Collection summary for one fee:
 * { collected, percent, paidCount, studentCount }
 * percent = how many of the students who paid something have paid in full.
 * (There is no member list yet, so we cannot count people who paid nothing.)
 */
export const summarizeCollection = (fee, payments, today) => {
  checkFee(fee);
  requireList(payments, 'Payments');

  const students = Object.values(groupByStudent(payments)).map((studentPayments) =>
    summarizeStudent(fee, studentPayments, today),
  );
  const paidCount = students.filter(({ status }) => status === 'Paid').length;
  const studentCount = students.length;

  return {
    collected: roundMoney(sumPayments(payments)),
    percent: studentCount === 0 ? 0 : Math.round((paidCount / studentCount) * 100),
    paidCount,
    studentCount,
  };
};

// ===================== Validation (returns cleaned data) =====================

/**
 * Checks fee form data and returns a clean object with real numbers.
 * Throws on the FIRST problem found.
 */
export const validateFee = (data) => {
  if (!data || typeof data !== 'object') throw new Error('Fee details are missing.');

  const title = cleanText(data.title);
  if (title.length < 3 || title.length > 80) throw new Error('Title must be 3 to 80 characters.');

  const category = cleanText(data.category);
  if (!FEE_CATEGORIES.includes(category)) {
    throw new Error(`Category must be one of: ${FEE_CATEGORIES.join(', ')}.`);
  }

  const description = cleanText(data.description);
  if (description.length > 300) throw new Error('Description must be 300 characters or less.');

  const amount = toNumber(data.amount);
  requirePositive(amount, 'Amount');

  const dueDate = cleanText(data.dueDate);
  toDayNumber(dueDate, 'Due date');

  // Optional: an empty box means 0
  const penaltyPerDay = optionalNumber(data.penaltyPerDay);
  const penaltyCap = optionalNumber(data.penaltyCap);
  requireNonNegative(penaltyPerDay, 'Penalty per day');
  requireNonNegative(penaltyCap, 'Maximum penalty');

  // A checkbox sends "on" when ticked (FormData) and nothing when not; the API may send true
  const allowQuantity = data.allowQuantity === true || data.allowQuantity === 'on' || data.allowQuantity === 'true';
  if (allowQuantity && !QUANTITY_CATEGORIES.includes(category)) {
    throw new Error('Quantity is only for Uniform or Other (merch) fees. Dues, event fees and sanctions are one per student.');
  }

  // Optional: where members can send online payments, e.g. "0917 123 4567 (Carlo Reyes)".
  // An empty box means this fee does not accept that method.
  const accounts = {};
  PAYMENT_METHODS.forEach((method) => {
    const field = ACCOUNT_FIELDS[method];
    accounts[field] = cleanText(data[field]);
    if (accounts[field].length > 100) throw new Error(`${method} account details must be 100 characters or less.`);
  });

  return {
    title,
    description,
    category,
    amount: roundMoney(amount),
    dueDate,
    penaltyPerDay: roundMoney(penaltyPerDay),
    penaltyCap: roundMoney(penaltyCap),
    allowQuantity,
    ...accounts,
  };
};

/** The methods a fee accepts: the ones whose account details are filled in. */
export const acceptedMethods = (fee) => {
  checkFee(fee);
  return PAYMENT_METHODS.filter((method) => cleanText(fee[ACCOUNT_FIELDS[method]]) !== '');
};

/**
 * Price × quantity, in pesos. Counted in whole centavos so 0.1 + 0.2 style rounding
 * errors cannot happen.   expectedTotal(450, 2) → 900
 */
export const expectedTotal = (feeAmount, quantity) => {
  requirePositive(feeAmount, 'Fee amount');
  if (!Number.isInteger(quantity) || quantity < 1) throw new Error('Quantity must be a whole number of 1 or more.');
  return (Math.round(feeAmount * 100) * quantity) / 100;
};

/**
 * Checks a member's online payment submission for this fee. Returns
 * { studentName, studentId, method, quantity, amount, referenceNumber }. Throws on the FIRST problem.
 * The amount must be EXACTLY fee amount × quantity (not one centavo more or less).
 * Whether the FEE accepts the method, and whether the reference number is new, need the
 * database, so the server checks those.
 */
export const validateSubmission = (data, fee) => {
  if (!data || typeof data !== 'object') throw new Error('Payment details are missing.');
  checkFee(fee);

  const studentName = cleanText(data.studentName);
  if (studentName.length < 2 || studentName.length > 100) {
    throw new Error('Student name must be 2 to 100 characters.');
  }

  const studentId = cleanText(data.studentId);
  if (!STUDENT_ID_PATTERN.test(studentId)) {
    throw new Error('Student ID must use the format YYYY-NNNN, e.g. 2024-0123.');
  }

  const method = cleanText(data.method);
  if (!PAYMENT_METHODS.includes(method)) {
    throw new Error(`Payment method must be one of: ${PAYMENT_METHODS.join(', ')}.`);
  }

  // An empty or missing quantity means 1 (fees without quantity do not show the box)
  const quantity = String(data.quantity ?? '').trim() === '' ? 1 : Number(data.quantity);
  if (!Number.isInteger(quantity) || quantity < 1 || quantity > MAX_QUANTITY) {
    throw new Error(`Quantity must be a whole number from 1 to ${MAX_QUANTITY}.`);
  }
  if (!fee.allowQuantity && quantity !== 1) {
    throw new Error('This fee is one per student, so the quantity must be 1.');
  }

  const amount = toNumber(data.amount);
  requirePositive(amount, 'Amount');
  const total = expectedTotal(fee.amount, quantity);
  if (Math.round(amount * 100) !== Math.round(total * 100)) {
    const breakdown = quantity > 1 ? ` (${formatPeso(fee.amount)} × ${quantity})` : '';
    throw new Error(`Amount must be exactly ${formatPeso(total)}${breakdown}.`);
  }

  const referenceNumber = cleanText(data.referenceNumber);
  if (referenceNumber === '') throw new Error('Reference number is required.');
  if (referenceNumber.length > 40) throw new Error('Reference number must be 40 characters or less.');

  return { studentName, studentId, method, quantity, amount: roundMoney(amount), referenceNumber };
};

/** Confirming a submission: the officer gives the OR number they issued. Returns { orNumber }. */
export const validateConfirmation = (data) => {
  const orNumber = cleanText(data?.orNumber);
  if (orNumber.length < 1 || orNumber.length > 30) throw new Error('OR number must be 1 to 30 characters.');
  return { orNumber };
};

/** Rejecting a submission: a reason is required, so the member knows what to fix. Returns { reason }. */
export const validateRejection = (data) => {
  const reason = cleanText(data?.reason);
  if (reason.length < 3 || reason.length > 200) throw new Error('Reason must be 3 to 200 characters.');
  return { reason };
};

/**
 * Checks payment form data and returns a clean object with a real number amount.
 * Throws on the FIRST problem found.
 */
export const validatePayment = (data) => {
  if (!data || typeof data !== 'object') throw new Error('Payment details are missing.');

  const studentName = cleanText(data.studentName);
  if (studentName.length < 2 || studentName.length > 100) {
    throw new Error('Student name must be 2 to 100 characters.');
  }

  const studentId = cleanText(data.studentId);
  if (!STUDENT_ID_PATTERN.test(studentId)) {
    throw new Error('Student ID must use the format YYYY-NNNN, e.g. 2024-0123.');
  }

  const amountPaid = toNumber(data.amountPaid);
  requirePositive(amountPaid, 'Amount paid');

  const paidDate = cleanText(data.paidDate);
  toDayNumber(paidDate, 'Date paid');

  const orNumber = cleanText(data.orNumber);
  if (orNumber.length < 1 || orNumber.length > 30) throw new Error('OR number must be 1 to 30 characters.');

  return { studentName, studentId, amountPaid: roundMoney(amountPaid), paidDate, orNumber };
};

/**
 * Checks register form data. Returns { name, email, password, role, orgName }.
 * Email is lower-cased so "Juan@DOrSU.edu.ph" and "juan@dorsu.edu.ph" are the same account.
 * The password is NOT trimmed: spaces are allowed and count.
 */
export const validateRegistration = (data) => {
  if (!data || typeof data !== 'object') throw new Error('Account details are missing.');

  const name = cleanText(data.name);
  if (name.length < 2 || name.length > 100) throw new Error('Name must be 2 to 100 characters.');

  const email = cleanText(data.email).toLowerCase();
  if (!EMAIL_PATTERN.test(email) || email.length > 254) throw new Error('Enter a valid email address.');

  const password = typeof data.password === 'string' ? data.password : '';
  if (password.length < MIN_PASSWORD_LENGTH || password.length > 72) {
    // bcrypt only uses the first 72 bytes, so longer passwords are refused
    throw new Error(`Password must be ${MIN_PASSWORD_LENGTH} to 72 characters.`);
  }

  const role = cleanText(data.role);
  if (!USER_ROLES.includes(role)) throw new Error('Role must be officer or member.');

  const orgName = cleanText(data.orgName);
  if (role === 'officer' && orgName.length < 2) throw new Error('Officers must enter their organization name.');
  if (orgName.length > 100) throw new Error('Organization name must be 100 characters or less.');

  return { name, email, password, role, orgName };
};

/** Checks log-in form data. Returns { email, password }. */
export const validateLogin = (data) => {
  if (!data || typeof data !== 'object') throw new Error('Log-in details are missing.');
  const email = cleanText(data.email).toLowerCase();
  const password = typeof data.password === 'string' ? data.password : '';
  if (!email || !password) throw new Error('Enter your email and password.');
  return { email, password };
};
