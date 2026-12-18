// seed.js — fills the database with sample data.   Run:  npm run seed
//
// WARNING: it first DELETES all users, fees and payments, so the database is
// exactly the sample data afterwards. Use it to start fresh or to reset a demo.
import { db } from './db.js';
import { hashPassword } from './passwords.js';
import { users, fees, payments } from './sampleData.js';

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
  `INSERT INTO fees (id, title, description, category, amount, due_date, penalty_per_day, penalty_cap, owner)
   VALUES (@id, @title, @description, @category, @amount, @dueDate, @penaltyPerDay, @penaltyCap, @owner)`,
);
const insertPayment = db.prepare(
  `INSERT INTO payments (id, fee_id, student_name, student_id, amount_paid, paid_date, or_number, recorded_by)
   VALUES (@id, @feeId, @studentName, @studentId, @amountPaid, @paidDate, @orNumber, @recordedBy)`,
);

// A transaction: either EVERYTHING below is saved, or (on any error) nothing is
const seed = db.transaction(() => {
  // Children first, because payments point to fees and fees point to users
  db.exec('DELETE FROM payments; DELETE FROM fees; DELETE FROM users;');

  // Each @name in the SQL takes the value with the same name from the object
  usersWithHashes.forEach((user) => insertUser.run(user));
  fees.forEach((fee) => insertFee.run({ ...fee, owner: OFFICER_ID }));
  payments.forEach((payment) => insertPayment.run({ ...payment, recordedBy: OFFICER_ID }));
});

seed();

console.log(`Seeded ${users.length} users, ${fees.length} fees and ${payments.length} payments.`);
console.log('Demo accounts:');
users.forEach(({ role, email, password }) => console.log(`  ${role.padEnd(8)} ${email}  /  ${password}`));

db.close();
