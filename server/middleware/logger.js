// logger.js — prints one line per request, e.g.
//   POST /api/fees/2/payments → 201 (4 ms)
// Middleware = a function (req, res, next) that runs before the route; next() passes control on.
export const logger = (req, res, next) => {
  const start = Date.now();

  // 'finish' fires after the response is sent, so the status code is known by then
  res.on('finish', () => {
    console.log(`${req.method} ${req.originalUrl} → ${res.statusCode} (${Date.now() - start} ms)`);
  });

  next();
};
