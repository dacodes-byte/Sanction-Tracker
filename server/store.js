// store.js — all reading and writing of the SQLite database.
//
// Activity 6: same function names as the in-memory version from Activity 5, so the
// controllers hardly changed. The functions stay async (they return Promises) to keep
// the controllers' `await` the same.
//
// SECURITY: every value from a user goes in through a "?" or "@name" placeholder.
// better-sqlite3 sends those values separately from the SQL text, so they can never
// change the query (no SQL injection). We never build SQL by joining user text.
//
// The store does NOT validate: the controllers validate first (with logic.js).
import { db } from './db.js';

// ---------- Row → object (snake_case columns → camelCase fields) ----------

const toUser = (row) =>
  row && { id: row.id, name: row.name, email: row.email, role: row.role, orgName: row.org_name };

const toFee = (row) =>
  row && {
    id: row.id,
    title: row.title,
    description: row.description,
    category: row.category,
    amount: row.amount,
    dueDate: row.due_date,
    penaltyPerDay: row.penalty_per_day,
    penaltyCap: row.penalty_cap,
    gcashAccount: row.gcash_account,
    mayaAccount: row.maya_account,
    bankAccount: row.bank_account,
    allowQuantity: row.allow_quantity === 1, // SQLite has no true/false: it stores 1 or 0
    ownerId: row.owner,
    ownerName: row.owner_name, // from the JOIN with users
  };

const toPayment = (row) =>
  row && {
    id: row.id,
    feeId: row.fee_id,
    studentName: row.student_name,
    studentId: row.student_id,
    amountPaid: row.amount_paid,
    paidDate: row.paid_date,
    orNumber: row.or_number,
    recordedBy: row.recorded_by,
  };

const toSubmission = (row) =>
  row && {
    id: row.id,
    feeId: row.fee_id,
    submittedBy: row.submitted_by,
    studentName: row.student_name,
    studentId: row.student_id,
    method: row.method,
    quantity: row.quantity,
    amount: row.amount,
    referenceNumber: row.reference_number,
    status: row.status,
    rejectReason: row.reject_reason,
    paymentId: row.payment_id,
    submittedAt: row.submitted_at,
    reviewedAt: row.reviewed_at,
  };

// ---------- Users ----------

// Includes passwordHash — only the login code needs it. Never send it to the browser.
export const findUserByEmail = async (email) => {
  const row = db.prepare('SELECT * FROM users WHERE email = ?').get(email);
  return row ? { ...toUser(row), passwordHash: row.password_hash } : null;
};

export const findUserById = async (id) => toUser(db.prepare('SELECT * FROM users WHERE id = ?').get(id)) ?? null;

export const createUser = async ({ name, email, passwordHash, role, orgName }) => {
  const { lastInsertRowid } = db
    .prepare(
      `INSERT INTO users (name, email, password_hash, role, org_name)
       VALUES (@name, @email, @passwordHash, @role, @orgName)`,
    )
    .run({ name, email, passwordHash, role, orgName });
  return findUserById(Number(lastInsertRowid));
};

// ---------- Fees ----------

// Every fee query joins users to get the owner's name
const FEE_SELECT = `
  SELECT fees.*, users.name AS owner_name
  FROM fees JOIN users ON users.id = fees.owner`;

// In LIKE, % and _ are wildcards. Escape them so a search for "50%" means the text "50%".
const escapeLike = (text) => text.replace(/[\\%_]/g, (char) => `\\${char}`);

// Filter by search text and category, then return one page. { total, fees }
export const listFees = async ({ search, category, page, limit }) => {
  // Only these fixed SQL pieces are joined together; the values go in as @placeholders
  const conditions = [];
  const params = { limit, offset: (page - 1) * limit };
  if (category) {
    conditions.push('fees.category = @category');
    params.category = category;
  }
  if (search) {
    conditions.push("(fees.title LIKE @like ESCAPE '\\' OR fees.description LIKE @like ESCAPE '\\')");
    params.like = `%${escapeLike(search)}%`;
  }
  const where = conditions.length > 0 ? `WHERE ${conditions.join(' AND ')}` : '';

  const { total } = db.prepare(`SELECT COUNT(*) AS total FROM fees ${where}`).get(params);
  const rows = db
    .prepare(`${FEE_SELECT} ${where} ORDER BY fees.id DESC LIMIT @limit OFFSET @offset`)
    .all(params);
  return { total, fees: rows.map(toFee) };
};

export const findFee = async (id) => toFee(db.prepare(`${FEE_SELECT} WHERE fees.id = ?`).get(id)) ?? null;

export const createFee = async (data, ownerId) => {
  const { lastInsertRowid } = db
    .prepare(
      `INSERT INTO fees (title, description, category, amount, due_date, penalty_per_day, penalty_cap,
                         gcash_account, maya_account, bank_account, allow_quantity, owner)
       VALUES (@title, @description, @category, @amount, @dueDate, @penaltyPerDay, @penaltyCap,
               @gcashAccount, @mayaAccount, @bankAccount, @allowQuantity, @ownerId)`,
    )
    // better-sqlite3 cannot store true/false, so the boolean becomes 1 or 0
    .run({ ...data, allowQuantity: data.allowQuantity ? 1 : 0, ownerId });
  return findFee(Number(lastInsertRowid));
};

// Returns the updated fee, or null if there is no fee with this id. The owner never changes.
export const updateFee = async (id, data) => {
  const { changes } = db
    .prepare(
      `UPDATE fees SET title = @title, description = @description, category = @category,
         amount = @amount, due_date = @dueDate, penalty_per_day = @penaltyPerDay, penalty_cap = @penaltyCap,
         gcash_account = @gcashAccount, maya_account = @mayaAccount, bank_account = @bankAccount,
         allow_quantity = @allowQuantity
       WHERE id = @id`,
    )
    .run({ ...data, allowQuantity: data.allowQuantity ? 1 : 0, id });
  return changes === 0 ? null : findFee(id);
};

// Returns true if deleted. Its payments are deleted by the database (ON DELETE CASCADE).
export const deleteFee = async (id) => db.prepare('DELETE FROM fees WHERE id = ?').run(id).changes > 0;

// ---------- Payments ----------

export const findPaymentsForFee = async (feeId) =>
  db.prepare('SELECT * FROM payments WHERE fee_id = ? ORDER BY paid_date, id').all(feeId).map(toPayment);

export const findPayment = async (id) => toPayment(db.prepare('SELECT * FROM payments WHERE id = ?').get(id)) ?? null;

// The column is COLLATE NOCASE, so "or-1" finds "OR-1"
export const findPaymentByOrNumber = async (orNumber) =>
  toPayment(db.prepare('SELECT * FROM payments WHERE or_number = ?').get(orNumber)) ?? null;

export const createPayment = async (feeId, data, recordedBy) => {
  const { lastInsertRowid } = db
    .prepare(
      `INSERT INTO payments (fee_id, student_name, student_id, amount_paid, paid_date, or_number, recorded_by)
       VALUES (@feeId, @studentName, @studentId, @amountPaid, @paidDate, @orNumber, @recordedBy)`,
    )
    .run({ ...data, feeId, recordedBy });
  return findPayment(Number(lastInsertRowid));
};

// Returns true if deleted
export const deletePayment = async (id) => db.prepare('DELETE FROM payments WHERE id = ?').run(id).changes > 0;

// ---------- Online payment submissions ----------
// Newest first, so the officer sees the latest submissions at the top

export const findSubmissionsForFee = async (feeId) =>
  db.prepare('SELECT * FROM payment_submissions WHERE fee_id = ? ORDER BY id DESC').all(feeId).map(toSubmission);

// Only the submissions this user sent (a member must not see other students' submissions)
export const findSubmissionsForFeeBy = async (feeId, userId) =>
  db
    .prepare('SELECT * FROM payment_submissions WHERE fee_id = ? AND submitted_by = ? ORDER BY id DESC')
    .all(feeId, userId)
    .map(toSubmission);

export const findSubmission = async (id) =>
  toSubmission(db.prepare('SELECT * FROM payment_submissions WHERE id = ?').get(id)) ?? null;

// Rejected submissions do not block a reference number (same rule as the unique index in db.js).
// The column is COLLATE NOCASE, so "abc123" finds "ABC123".
export const findActiveSubmissionByReference = async (referenceNumber) =>
  toSubmission(
    db
      .prepare("SELECT * FROM payment_submissions WHERE reference_number = ? AND status <> 'Rejected'")
      .get(referenceNumber),
  ) ?? null;

export const createSubmission = async (feeId, data, submittedBy) => {
  const { lastInsertRowid } = db
    .prepare(
      `INSERT INTO payment_submissions (fee_id, submitted_by, student_name, student_id, method, quantity, amount, reference_number)
       VALUES (@feeId, @submittedBy, @studentName, @studentId, @method, @quantity, @amount, @referenceNumber)`,
    )
    .run({ ...data, feeId, submittedBy });
  return findSubmission(Number(lastInsertRowid));
};

// Confirm = record a real payment AND mark the submission Confirmed. Both happen in ONE
// transaction: if the payment cannot be saved (e.g. the OR number is used), nothing changes.
// The payment's date is the day the member submitted it (server's local date).
const confirmTransaction = db.transaction((submission, orNumber, reviewerId) => {
  const { lastInsertRowid: paymentId } = db
    .prepare(
      `INSERT INTO payments (fee_id, student_name, student_id, amount_paid, paid_date, or_number, recorded_by)
       SELECT fee_id, student_name, student_id, amount, date(submitted_at, 'localtime'), @orNumber, @reviewerId
       FROM payment_submissions WHERE id = @id`,
    )
    .run({ id: submission.id, orNumber, reviewerId });
  db.prepare(
    `UPDATE payment_submissions
     SET status = 'Confirmed', payment_id = @paymentId, reviewed_by = @reviewerId, reviewed_at = datetime('now')
     WHERE id = @id`,
  ).run({ id: submission.id, paymentId, reviewerId });
  return Number(paymentId);
});

// Returns { submission, payment }
export const confirmSubmission = async (submission, orNumber, reviewerId) => {
  const paymentId = confirmTransaction(submission, orNumber, reviewerId);
  return { submission: await findSubmission(submission.id), payment: await findPayment(paymentId) };
};

export const rejectSubmission = async (id, reason, reviewerId) => {
  db.prepare(
    `UPDATE payment_submissions
     SET status = 'Rejected', reject_reason = @reason, reviewed_by = @reviewerId, reviewed_at = datetime('now')
     WHERE id = @id`,
  ).run({ id, reason, reviewerId });
  return findSubmission(id);
};
