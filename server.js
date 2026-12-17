// server.js — starts the Sanction Tracker web server.
//
// Run with:  npm start   (then open http://localhost:3000)
//
// Middleware runs in the order it is added with app.use():
//   1. express.json()   reads JSON request bodies into req.body
//   2. logger           prints each request and its status
//   3. express.static   sends files from public/ (HTML, CSS, JS, images)
//   4. /api routers     the REST API
//   5. notFound         nothing matched → 404
//   6. errorHandler     turns every error into a JSON response (must be last)
import path from 'node:path';
import express from 'express';
import feeRoutes from './server/routes/feeRoutes.js';
import paymentRoutes from './server/routes/paymentRoutes.js';
import { logger } from './server/middleware/logger.js';
import { notFound } from './server/middleware/notFound.js';
import { errorHandler } from './server/middleware/errorHandler.js';

const app = express();
const PORT = process.env.PORT || 3000;

app.use(express.json());
app.use(logger);
// import.meta.dirname = the folder this file is in, so it works from any working directory
app.use(express.static(path.join(import.meta.dirname, 'public')));

app.use('/api/fees', feeRoutes);
app.use('/api/payments', paymentRoutes);

app.use(notFound);
app.use(errorHandler);

app.listen(PORT, () => {
  console.log(`Sanction Tracker running at http://localhost:${PORT}`);
});
