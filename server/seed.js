// seed.js — fills the database with sample data.   Run:  npm run seed
//
// WARNING: it first DELETES all users, fees and payments, so the database is
// exactly the sample data afterwards. Use it to start fresh or to reset a demo.
import { db } from './db.js';
import { hashPassword } from './passwords.js';
import { users, fees, payments, submissions } from './sampleData.js';

const OFFICER_ID = 1; // owner of every sample fee (see sampleData.js)

// Hash the passwords first: bcrypt is async, but a better-sqlite3 transaction must not await
const usersWithHashes = await Promise.all(
  users.map(async (user) => ({ ...user, passwordHash: await hashPassword(user.password) })),
);

const insertUser = db.prepare(
  `INSERT INTO users (id, name, email, password_hash, role, org_name)
   VALUES (@id, @name, @email, @passwordHash, @role, @orgName)`,
);
const insertFee = db.prepare(
  `INSERT INTO fees (id, title, description, category, amount, due_date, penalty_per_day, penalty_cap,
                     gcash_account, maya_account, bank_account, allow_quantity, owner)
   VALUES (@id, @title, @description, @category, @amount, @dueDate, @penaltyPerDay, @penaltyCap,
           @gcashAccount, @mayaAccount, @bankAccount, @allowQuantity, @owner)`,
);
const insertPayment = db.prepare(
  `INSERT INTO payments (id, fee_id, student_name, student_id, amount_paid, paid_date, or_number, recorded_by)
   VALUES (@id, @feeId, @studentName, @studentId, @amountPaid, @paidDate, @orNumber, @recordedBy)`,
);

const insertSubmission = db.prepare(
  `INSERT INTO payment_submissions (id, fee_id, submitted_by, student_name, student_id, method, quantity, amount,
                                    reference_number, status, reject_reason, reviewed_by, reviewed_at)
   VALUES (@id, @feeId, @submittedBy, @studentName, @studentId, @method, @quantity, @amount,
           @referenceNumber, @status, @rejectReason, @reviewedBy, @reviewedAt)`,
);

// A transaction: either EVERYTHING below is saved, or (on any error) nothing is
const seed = db.transaction(() => {
  // Children first, because payments point to fees and fees point to users
  db.exec('DELETE FROM payment_submissions; DELETE FROM payments; DELETE FROM fees; DELETE FROM users;');

  // Each @name in the SQL takes the value with the same name from the object
  usersWithHashes.forEach((user) => insertUser.run(user));
  // Fees without account details get '' (= that fee does not take online payments).
  // allowQuantity true/false becomes 1/0, because SQLite has no booleans.
  fees.forEach((fee) =>
    insertFee.run({
      gcashAccount: '',
      mayaAccount: '',
      bankAccount: '',
      ...fee,
      allowQuantity: fee.allowQuantity ? 1 : 0,
      owner: OFFICER_ID,
    }),
  );
  payments.forEach((payment) => insertPayment.run({ ...payment, recordedBy: OFFICER_ID }));
  // A rejected sample was reviewed by the officer; pending ones were not reviewed yet
  submissions.forEach((submission) => {
    const reviewed = submission.status !== 'Pending';
    insertSubmission.run({
      quantity: 1,
      ...submission,
      reviewedBy: reviewed ? OFFICER_ID : null,
      reviewedAt: reviewed ? '2026-12-15 09:00:00' : null,
    });
  });
});

seed();

console.log(
  `Seeded ${users.length} users, ${fees.length} fees, ${payments.length} payments and ${submissions.length} online submissions.`,
);
console.log('Demo accounts:');
users.forEach(({ role, email, password }) => console.log(`  ${role.padEnd(8)} ${email}  /  ${password}`));

db.close();
