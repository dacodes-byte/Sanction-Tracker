// httpError.js — small helpers to create errors that carry an HTTP status code.
// The error-handling middleware reads error.status and sends it to the client.

// httpError(404, 'Fee not found.') → an Error with .status = 404
export const httpError = (status, message) => Object.assign(new Error(message), { status });

// Run a logic.js validator. Its errors mean "the client sent bad data" → 400.
// Returns the cleaned data when it is valid.
export const validateOr400 = (validate, data) => {
  try {
    return validate(data);
  } catch (error) {
    throw httpError(400, error.message);
  }
};

// URL ids must be whole numbers 1, 2, 3...  "abc", "0", "1.5" → 400
export const parseId = (value, label) => {
  const id = Number(value);
  if (!Number.isInteger(id) || id < 1) throw httpError(400, `${label} must be a whole number above 0.`);
  return id;
};
