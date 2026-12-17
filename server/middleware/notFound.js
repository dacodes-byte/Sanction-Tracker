// notFound.js — runs when no static file and no route matched the request.
// It is registered AFTER the routers, so it only sees requests nobody else answered.
import { httpError } from '../httpError.js';

export const notFound = (req, res, next) => {
  next(httpError(404, `Not found: ${req.method} ${req.originalUrl}`));
};
