// auth-page.js — prevalidation for the log-in and register forms.
// Both pages load this file; <body data-page="login|register"> tells us which rules to use.
import { validateForm, enableLiveValidation, EMAIL_PATTERN } from './validate.js';

const form = document.querySelector('#auth-form');
const status = document.querySelector('#form-status');
const { page } = document.body.dataset; // destructuring: same as document.body.dataset.page

// Rules shared by both forms
const emailRule = (value) => (EMAIL_PATTERN.test(value) ? '' : 'Enter a valid email, e.g. juan@dorsu.edu.ph.');

const loginRules = {
  email: emailRule,
  password: (value) => (value ? '' : 'Enter your password.'),
};

const registerRules = {
  name: (value) => (value.length >= 2 ? '' : 'Enter your full name.'),
  email: emailRule,
  role: (value) => (value ? '' : 'Choose officer or member.'),
  // The second parameter is the whole form, so a rule can look at another field
  orgName: (value, theForm) =>
    theForm.elements.role.value === 'officer' && !value ? 'Officers must enter their organization.' : '',
  password: (value) => (value.length >= 8 ? '' : 'Use at least 8 characters.'),
  confirmPassword: (value, theForm) =>
    value === theForm.elements.password.value.trim() && value ? '' : 'Passwords do not match.',
};

const rules = page === 'register' ? registerRules : loginRules;

enableLiveValidation(form, rules);

form.addEventListener('submit', (event) => {
  event.preventDefault();
  status.textContent = '';
  status.classList.remove('form-status--success');

  if (!validateForm(form, rules)) return;

  // Activity 1: no accounts yet (login with bcrypt + JWT is Activity 6).
  status.textContent = 'Looks good! Accounts will work once the server is added in a later version.';
  status.classList.add('form-status--success');
});
