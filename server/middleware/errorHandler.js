// errorHandler.js — the ONE place that turns errors into HTTP responses.
// Express knows it is an error handler because it has 4 parameters (error, req, res, next).
// It must be registered last in server.js.
//
// Every error response has the same shape: { "error": "message" }
// (public/js/model.js reads that "error" field and shows it to the user.)
export const errorHandler = (error, req, res, next) => {
  // express.json() could not read the body → the client sent broken JSON
  if (error.type === 'entity.parse.failed') {
    return res.status(400).json({ error: 'The request body is not valid JSON.' });
  }

  // The database refused a duplicate (e.g. two requests with the same OR number at
  // the same moment, after both passed the controller's check)
  if (error.code === 'SQLITE_CONSTRAINT_UNIQUE') {
    return res.status(409).json({ error: 'This record already exists.' });
  }

  // Errors we created with httpError(status, message) carry their own status
  const status = error.status ?? 500;

  if (status >= 500) {
    // A bug or crash: log the details for us, but do not show them to users
    console.error(error);
    return res.status(500).json({ error: 'Something went wrong on the server. Please try again.' });
  }

  res.status(status).json({ error: error.message });
};
