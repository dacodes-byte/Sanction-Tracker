// authController.js — register, log in, and "who am I?".
import * as store from '../store.js';
import { validateRegistration, validateLogin } from '../../public/js/logic.js';
import { hashPassword, checkPassword } from '../passwords.js';
import { createToken } from '../tokens.js';
import { httpError, validateOr400 } from '../httpError.js';

// The answer to register and login: the token plus the user WITHOUT the password hash
const authResponse = (user) => ({
  token: createToken(user),
  user: { id: user.id, name: user.name, email: user.email, role: user.role, orgName: user.orgName },
});

// POST /api/auth/register → 201 { token, user } | 400 | 409 email already used
export const register = async (req, res, next) => {
  try {
    const { password, ...details } = validateOr400(validateRegistration, req.body);

    if (await store.findUserByEmail(details.email)) {
      throw httpError(409, 'An account with this email already exists. Try logging in.');
    }

    // Only the hash is stored — never the password itself
    const user = await store.createUser({ ...details, passwordHash: await hashPassword(password) });
    res.status(201).json(authResponse(user));
  } catch (error) {
    next(error);
  }
};

// POST /api/auth/login → 200 { token, user } | 400 | 401
export const login = async (req, res, next) => {
  try {
    const { email, password } = validateOr400(validateLogin, req.body);
    const user = await store.findUserByEmail(email);

    // Same message for "no such email" and "wrong password", so nobody can use this
    // form to find out which emails have accounts
    if (!user || !(await checkPassword(password, user.passwordHash))) {
      throw httpError(401, 'Wrong email or password.');
    }

    res.status(200).json(authResponse(user));
  } catch (error) {
    next(error);
  }
};

// GET /api/auth/me → 200 user | 401   (requireAuth already loaded req.user)
export const me = async (req, res) => {
  res.status(200).json(req.user);
};
