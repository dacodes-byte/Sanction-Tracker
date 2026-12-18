// auth.js — middleware that protects routes.
//
//   requireAuth     → 401 if there is no valid login token; otherwise sets req.user
//   requireOfficer  → 403 if the logged-in user is not an officer (use after requireAuth)
//
// Ownership ("only the officer who created this fee") is checked in the controllers,
// because they first have to load the fee to know who owns it.
import * as store from '../store.js';
import { readToken } from '../tokens.js';
import { httpError } from '../httpError.js';

// The browser sends:  Authorization: Bearer <token>
export const requireAuth = async (req, res, next) => {
  try {
    const [scheme, token] = (req.get('Authorization') ?? '').split(' ');
    if (scheme !== 'Bearer' || !token) throw httpError(401, 'Please log in first.');

    let payload;
    try {
      payload = readToken(token);
    } catch (error) {
      const message = error.name === 'TokenExpiredError'
        ? 'Your session has expired. Please log in again.'
        : 'Your login is not valid. Please log in again.';
      throw httpError(401, message);
    }

    // Load the user from the database, so a deleted account cannot keep using an old token
    const user = await store.findUserById(Number(payload.sub));
    if (!user) throw httpError(401, 'Your account no longer exists. Please log in again.');

    req.user = user; // the next middleware and the controller can use it
    next();
  } catch (error) {
    next(error);
  }
};

// 401 = "we do not know who you are"; 403 = "we know who you are, but you may not do this"
export const requireOfficer = (req, res, next) => {
  if (req.user?.role !== 'officer') {
    return next(httpError(403, 'Only officers can do this.'));
  }
  next();
};
