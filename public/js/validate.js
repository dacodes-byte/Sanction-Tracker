// validate.js — small helpers for form prevalidation (checking input before submit).
//
// How a form uses it:
//   const rules = { fieldName: (value, form) => 'error message' or '' (empty = OK) };
//   if (validateForm(form, rules)) { ...all good... }
//
// HTML convention: each input with id="x" has an error <p id="x-error"> right under it.

// These helpers only handle the friendly per-field messages (used by views/FormView.js).
// The real business rules live in logic.js (validateFee / validatePayment), which
// model.js runs again before saving; the controller catches and shows any error.

export const EMAIL_PATTERN = /^[^\s@]+@[^\s@]+\.[^\s@]+$/; // something@something.something

// Show one field's error (or clear it when message is '')
const setFieldError = (input, message) => {
  const errorEl = document.getElementById(`${input.id}-error`);
  errorEl.textContent = message;
  // aria-invalid tells screen readers the field has a problem; CSS also uses it for the red border
  input.setAttribute('aria-invalid', message ? 'true' : 'false');
};

// Run one rule on one input and show the result
const checkField = (input, rule, form) => {
  const message = rule(input.value.trim(), form);
  setFieldError(input, message);
  return message;
};

// Check every field. Returns true only when all rules pass.
// The first field with an error gets focus, so keyboard and screen-reader users land on it.
export const validateForm = (form, rules) => {
  let firstInvalid = null;

  for (const [name, rule] of Object.entries(rules)) {
    const input = form.elements[name];
    const message = checkField(input, rule, form);
    if (message && !firstInvalid) firstInvalid = input;
  }

  if (firstInvalid) firstInvalid.focus();
  return firstInvalid === null;
};

// While the user fixes a field that is already marked invalid, re-check it on every
// keystroke so the error disappears as soon as the value is OK.
// (We do NOT show errors while typing in a fresh field; that would be annoying.)
export const enableLiveValidation = (form, rules) => {
  form.addEventListener('input', (event) => {
    const input = event.target;
    const rule = rules[input.name];
    if (rule && input.getAttribute('aria-invalid') === 'true') {
      checkField(input, rule, form);
    }
  });
};

// Clear all errors, e.g. after a successful submit + form.reset()
export const clearErrors = (form, rules) => {
  Object.keys(rules).forEach((name) => setFieldError(form.elements[name], ''));
};

// Show the message under the submit button.
// type: 'success' | 'error' | '' (empty message + '' type clears it)
export const showFormStatus = (statusEl, message, type = '') => {
  statusEl.textContent = message;
  statusEl.classList.remove('form-status--success', 'form-status--error');
  if (type) statusEl.classList.add(`form-status--${type}`);
};
