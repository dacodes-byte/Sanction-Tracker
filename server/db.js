// db.js — opens the SQLite database file and creates the tables if they do not exist yet.
//
// SQLite keeps the whole database in ONE file (DB_FILE in .env, default
// data/sanction-tracker.db), so the data survives a server restart.
// better-sqlite3 runs queries synchronously: simple to read, and fast for one server.
import fs from 'node:fs';
import path from 'node:path';
import Database from 'better-sqlite3';
import { FEE_CATEGORIES, USER_ROLES } from '../public/js/logic.js';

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

  -- Indexes make "all fees of this owner" and "all payments of this fee" fast
  CREATE INDEX IF NOT EXISTS idx_fees_owner   ON fees(owner);
  CREATE INDEX IF NOT EXISTS idx_payments_fee ON payments(fee_id);
`);
