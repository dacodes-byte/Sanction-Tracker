// SubmissionFormView.js — the member's "Submit your payment" form (online payment).
import FormView from './FormView.js';
import { STUDENT_ID_PATTERN } from '../logic.js';

class SubmissionFormView extends FormView {
  _parentElement = document.querySelector('#submission-form-card');
  _form = document.querySelector('#submission-form');
  _status = document.querySelector('#submission-status');

  // Friendly per-field messages. The real rules run again in logic.js (validateSubmission).
  _rules = {
    method: (value) => (value ? '' : 'Choose how you paid.'),
    studentName: (value) => (value.length < 2 ? 'Enter your full name.' : ''),
    studentId: (value) => (STUDENT_ID_PATTERN.test(value) ? '' : 'Use the format YYYY-NNNNN, e.g. 2023-01234.'),
    amount: (value) => (Number(value) > 0 ? '' : 'Enter an amount greater than ₱0.'),
    referenceNumber: (value) => (value ? '' : 'Enter the reference number from your app.'),
  };

  // Only the methods this fee accepts can be chosen. new Option() sets plain text,
  // so no escaping is needed. The member's name is filled in to save typing.
  setChoices(methods, studentName) {
    const select = this._form.elements.method;
    select.replaceChildren(new Option('Choose…', ''), ...methods.map((method) => new Option(method, method)));
    if (methods.length === 1) select.value = methods[0];
    this._form.elements.studentName.value = studentName;
  }

  // After a successful submit: clear the payment boxes but keep name and ID (same student next time)
  clearPaymentFields() {
    ['amount', 'referenceNumber'].forEach((name) => {
      this._form.elements[name].value = '';
    });
  }
}

export default new SubmissionFormView();
