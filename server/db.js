// db.js — opens the SQLite database file and creates the tables if they do not exist yet.
//
// SQLite keeps the whole database in ONE file (DB_FILE in .env, default
// data/sanction-tracker.db), so the data survives a server restart.
// better-sqlite3 runs queries synchronously: simple to read, and fast for one server.
import fs from 'node:fs';
import path from 'node:path';
import Database from 'better-sqlite3';
import { FEE_CATEGORIES, USER_ROLES, PAYMENT_METHODS, SUBMISSION_STATUSES } from '../public/js/logic.js';

const DB_FILE = process.env.DB_FILE || 'data/sanction-tracker.db';

// Make sure the folder exists (e.g. data/), then open (or create) the file
fs.mkdirSync(path.dirname(DB_FILE), { recursive: true });
export const db = new Database(DB_FILE);

// SQLite does NOT check foreign keys unless you turn it on, for every connection
db.pragma('foreign_keys = ON');
// WAL mode: reading and writing at the same time works better
db.pragma('journal_mode = WAL');

// Allowed values come from logic.js, so the database and the app agree.
// They are our own constants (not user input), so building this text is safe.
const sqlList = (values) => values.map((value) => `'${value}'`).join(', ');

// Tables and columns use snake_case (SQL style). store.js turns rows into the
// camelCase objects the rest of the app uses.
db.exec(`
  CREATE TABLE IF NOT EXISTS users (
    id            INTEGER PRIMARY KEY,
    name          TEXT    NOT NULL,
    email         TEXT    NOT NULL UNIQUE COLLATE NOCASE,
    password_hash TEXT    NOT NULL,
    role          TEXT    NOT NULL CHECK (role IN (${sqlList(USER_ROLES)})),
    org_name      TEXT    NOT NULL DEFAULT '',
    created_at    TEXT    NOT NULL DEFAULT (datetime('now'))
  );

  CREATE TABLE IF NOT EXISTS fees (
    id              INTEGER PRIMARY KEY,
    title           TEXT    NOT NULL,
    description     TEXT    NOT NULL DEFAULT '',
    category        TEXT    NOT NULL CHECK (category IN (${sqlList(FEE_CATEGORIES)})),
    amount          REAL    NOT NULL CHECK (amount > 0),
    due_date        TEXT    NOT NULL,
    penalty_per_day REAL    NOT NULL DEFAULT 0 CHECK (penalty_per_day >= 0),
    penalty_cap     REAL    NOT NULL DEFAULT 0 CHECK (penalty_cap >= 0),
    gcash_account   TEXT    NOT NULL DEFAULT '',
    maya_account    TEXT    NOT NULL DEFAULT '',
    bank_account    TEXT    NOT NULL DEFAULT '',
    allow_quantity  INTEGER NOT NULL DEFAULT 0 CHECK (allow_quantity IN (0, 1)), -- 1 = students may buy more than one
    owner           INTEGER NOT NULL REFERENCES users(id),
    created_at      TEXT    NOT NULL DEFAULT (datetime('now'))
  );

  CREATE TABLE IF NOT EXISTS payments (
    id           INTEGER PRIMARY KEY,
    fee_id       INTEGER NOT NULL REFERENCES fees(id) ON DELETE CASCADE,
    student_name TEXT    NOT NULL,
    student_id   TEXT    NOT NULL,
    amount_paid  REAL    NOT NULL CHECK (amount_paid > 0),
    paid_date    TEXT    NOT NULL,
    or_number    TEXT    NOT NULL UNIQUE COLLATE NOCASE,
    recorded_by  INTEGER NOT NULL REFERENCES users(id),
    created_at   TEXT    NOT NULL DEFAULT (datetime('now'))
  );

  -- Online payments a member says they made (GCash, Maya, bank). NOT money we received:
  -- the officer checks their own account, then confirms (→ a row in payments) or rejects.
  CREATE TABLE IF NOT EXISTS payment_submissions (
    id               INTEGER PRIMARY KEY,
    fee_id           INTEGER NOT NULL REFERENCES fees(id) ON DELETE CASCADE,
    submitted_by     INTEGER NOT NULL REFERENCES users(id),
    student_name     TEXT    NOT NULL,
    student_id       TEXT    NOT NULL,
    method           TEXT    NOT NULL CHECK (method IN (${sqlList(PAYMENT_METHODS)})),
    quantity         INTEGER NOT NULL DEFAULT 1 CHECK (quantity >= 1),
    amount           REAL    NOT NULL CHECK (amount > 0),     -- fee amount × quantity
    reference_number TEXT    NOT NULL COLLATE NOCASE,
    status           TEXT    NOT NULL DEFAULT 'Pending' CHECK (status IN (${sqlList(SUBMISSION_STATUSES)})),
    reject_reason    TEXT    NOT NULL DEFAULT '',
    payment_id       INTEGER REFERENCES payments(id) ON DELETE SET NULL, -- the payment made on Confirm
    reviewed_by      INTEGER REFERENCES users(id),
    submitted_at     TEXT    NOT NULL DEFAULT (datetime('now')),
    reviewed_at      TEXT
  );

  -- Indexes make "all fees of this owner" and "all payments of this fee" fast
  CREATE INDEX IF NOT EXISTS idx_fees_owner        ON fees(owner);
  CREATE INDEX IF NOT EXISTS idx_payments_fee      ON payments(fee_id);
  CREATE INDEX IF NOT EXISTS idx_submissions_fee   ON payment_submissions(fee_id);

  -- A reference number can be used only once. Rejected submissions do not count, so a
  -- member whose submission was rejected (e.g. wrong amount) can send the same reference again.
  -- (A "partial" index: it only covers the rows that match the WHERE.)
  CREATE UNIQUE INDEX IF NOT EXISTS idx_submissions_reference
    ON payment_submissions(reference_number COLLATE NOCASE) WHERE status <> 'Rejected';
`);

// Student IDs changed from YYYY-NNNNN to YYYY-NNNN (e.g. 2024-01234 → 2024-1234). Old rows whose
// 5 digits start with 0 are changed by dropping that 0; nothing is lost. GLOB is SQLite's simple
// pattern match ([0-9] = one digit). This only changes rows still in the old format.
const OLD_ID = "'[0-9][0-9][0-9][0-9]-0[0-9][0-9][0-9][0-9]'";
['payments', 'payment_submissions'].forEach((table) => {
  db.exec(
    `UPDATE ${table} SET student_id = substr(student_id, 1, 5) || substr(student_id, 7)
     WHERE student_id GLOB ${OLD_ID}`, // our own fixed table names and pattern, no user input
  );
});

// An older database file can miss columns added later (online payments, quantity), and
// CREATE TABLE IF NOT EXISTS does not change a table that already exists. Add what is missing.
// Table, column and definition are our own fixed text below, never user input.
const addColumnIfMissing = (table, column, definition) => {
  const columns = db.pragma(`table_info(${table})`).map(({ name }) => name);
  if (!columns.includes(column)) db.exec(`ALTER TABLE ${table} ADD COLUMN ${column} ${definition}`);
};
addColumnIfMissing('fees', 'gcash_account', "TEXT NOT NULL DEFAULT ''");
addColumnIfMissing('fees', 'maya_account', "TEXT NOT NULL DEFAULT ''");
addColumnIfMissing('fees', 'bank_account', "TEXT NOT NULL DEFAULT ''");
addColumnIfMissing('fees', 'allow_quantity', 'INTEGER NOT NULL DEFAULT 0 CHECK (allow_quantity IN (0, 1))');
addColumnIfMissing('payment_submissions', 'quantity', 'INTEGER NOT NULL DEFAULT 1 CHECK (quantity >= 1)');
