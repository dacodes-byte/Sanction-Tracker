// AuthView.js — the log-in and register forms (one view, two pages).
// <body data-page="login|register"> decides which rules apply.
// The friendly per-field checks are here; the server checks again with logic.js.
import FormView from './FormView.js';
import { EMAIL_PATTERN, MIN_PASSWORD_LENGTH } from '../logic.js';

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
  orgName: (value, form) =>
    form.elements.role.value === 'officer' && !value ? 'Officers must enter their organization.' : '',
  password: (value) => (value.length >= MIN_PASSWORD_LENGTH ? '' : `Use at least ${MIN_PASSWORD_LENGTH} characters.`),
  confirmPassword: (value, form) =>
    value && value === form.elements.password.value.trim() ? '' : 'Passwords do not match.',
};

class AuthView extends FormView {
  _parentElement = document.querySelector('#auth-card');
  _form = document.querySelector('#auth-form');
  _status = document.querySelector('#form-status');
  _rules = document.body.dataset.page === 'register' ? registerRules : loginRules;
}

export default new AuthView();
