// passwords.js — the only place that hashes and checks passwords (bcrypt).
//
// We never store a password, only its bcrypt hash. bcrypt adds a random "salt" and is
// slow on purpose, so a stolen database cannot be turned back into passwords quickly.
import bcrypt from 'bcrypt';

// 10 rounds = 2^10 hashing steps (about 0.1 s per hash): slow for attackers, fine for login
const SALT_ROUNDS = 10;

export const hashPassword = (password) => bcrypt.hash(password, SALT_ROUNDS);

// true when the password matches the stored hash
export const checkPassword = (password, passwordHash) => bcrypt.compare(password, passwordHash);
