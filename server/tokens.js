// tokens.js — creates and checks login tokens (JWT = JSON Web Token).
//
// After a correct login the server gives the browser a token. The token says
// "user 3, officer" and is SIGNED with JWT_SECRET (from .env). The browser sends it back
// with every request; if anyone changes even one letter, the signature no longer matches.
// The secret never leaves the server.
import jwt from 'jsonwebtoken';

const secret = () => process.env.JWT_SECRET;

// sub ("subject") = the user's id, as text (that is how the JWT standard stores it)
export const createToken = (user) =>
  jwt.sign({ sub: String(user.id), role: user.role }, secret(), {
    expiresIn: process.env.JWT_EXPIRES_IN || '1d',
  });

// Returns the token's contents, or throws if it is fake, changed or expired
export const readToken = (token) => jwt.verify(token, secret());
