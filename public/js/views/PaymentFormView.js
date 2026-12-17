// PaymentFormView.js — the "Record a payment" form on the fee page.
import FormView from './FormView.js';
import { STUDENT_ID_PATTERN } from '../logic.js';

class PaymentFormView extends FormView {
  _parentElement = document.querySelector('#payment-form-section');
  _form = document.querySelector('#payment-form');
  _status = document.querySelector('#payment-status');

  // Friendly per-field messages. The real rules run again in logic.js (validatePayment).
  _rules = {
    studentName: (value) => (value.length < 2 ? 'Enter the student’s full name.' : ''),
    studentId: (value) =>
      STUDENT_ID_PATTERN.test(value) ? '' : 'Use the format YYYY-NNNNN, e.g. 2023-01234.',
    // Number('') and Number('abc') are not > 0, so one check covers empty, text and zero/negative
    amountPaid: (value) => (Number(value) > 0 ? '' : 'Enter an amount greater than ₱0.'),
    paidDate: (value) => (value ? '' : 'Pick the date on the receipt.'),
    orNumber: (value) => (value ? '' : 'Enter the OR number from the receipt.'),
  };
}

export default new PaymentFormView();
