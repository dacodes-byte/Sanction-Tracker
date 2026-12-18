// server.js — starts the Sanction Tracker web server.
//
// Run with:  npm start   (then open http://localhost:3000)
//
// Middleware runs in the order it is added with app.use():
//   1. express.json()   reads JSON request bodies into req.body
//   2. logger           prints each request and its status
//   3. express.static   sends files from public/ (HTML, CSS, JS, images)
//   4. /api routers     the REST API (fees, payments, online submissions, auth)
//   5. notFound         nothing matched → 404
//   6. errorHandler     turns every error into a JSON response (must be last)
import path from 'node:path';
import express from 'express';
import feeRoutes from './server/routes/feeRoutes.js';
import paymentRoutes from './server/routes/paymentRoutes.js';
import authRoutes from './server/routes/authRoutes.js';
import submissionRoutes from './server/routes/submissionRoutes.js';
import { logger } from './server/middleware/logger.js';
import { notFound } from './server/middleware/notFound.js';
import { errorHandler } from './server/middleware/errorHandler.js';

// Login tokens cannot be signed without a secret: stop with a clear message instead
// of failing later on the first login.
if (!process.env.JWT_SECRET) {
  console.error('JWT_SECRET is missing. Copy .env.example to .env and set JWT_SECRET (see README).');
  process.exit(1);
}

const app = express();
const PORT = process.env.PORT || 3000;

app.use(express.json());
app.use(logger);
// import.meta.dirname = the folder this file is in, so it works from any working directory
app.use(express.static(path.join(import.meta.dirname, 'public')));

app.use('/api/fees', feeRoutes);
app.use('/api/payments', paymentRoutes);
app.use('/api/submissions', submissionRoutes);
app.use('/api/auth', authRoutes);

app.use(notFound);
app.use(errorHandler);

app.listen(PORT, () => {
  console.log(`Sanction Tracker running at http://localhost:${PORT}`);
});
