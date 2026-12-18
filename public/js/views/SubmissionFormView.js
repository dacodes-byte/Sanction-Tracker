// SubmissionFormView.js — the member's "Submit your payment" form (online payment).
// For item fees (uniforms, merch) it also shows a Quantity box and the live total to send.
import FormView from './FormView.js';
import { STUDENT_ID_PATTERN, MAX_QUANTITY, expectedTotal } from '../logic.js';
import { formatPeso } from '../format.js';

class SubmissionFormView extends FormView {
  _parentElement = document.querySelector('#submission-form-card');
  _form = document.querySelector('#submission-form');
  _status = document.querySelector('#submission-status');
  _totalEl = document.querySelector('#expected-total');
  _feeAmount = 0; // set by setFee()

  // Friendly per-field messages. The real rules run again in logic.js (validateSubmission).
  _rules = {
    method: (value) => (value ? '' : 'Choose how you paid.'),
    studentName: (value) => (value.length < 2 ? 'Enter your full name.' : ''),
    studentId: (value) => (STUDENT_ID_PATTERN.test(value) ? '' : 'Use the format YYYY-NNNN, e.g. 2024-0123.'),
    quantity: (value) => (this._quantity(value) ? '' : `Enter a whole number from 1 to ${MAX_QUANTITY}.`),
    amount: (value) => {
      const total = this._total();
      if (total === null) return ''; // the quantity box already shows the problem
      // Compare in centavos, like logic.js, so 900 and 900.00 are the same
      return Math.round(Number(value) * 100) === Math.round(total * 100) ? '' : `Send exactly ${formatPeso(total)}.`;
    },
    referenceNumber: (value) => (value ? '' : 'Enter the reference number from your app.'),
  };

  // Set up the form for this fee: the methods it accepts, its price, and whether quantity is allowed.
  // new Option() sets plain text, so no escaping is needed. The member's name is filled in to save typing.
  setFee({ methods, studentName, feeAmount, allowQuantity }) {
    const select = this._form.elements.method;
    select.replaceChildren(new Option('Choose…', ''), ...methods.map((method) => new Option(method, method)));
    if (methods.length === 1) select.value = methods[0];
    this._form.elements.studentName.value = studentName;

    this._feeAmount = feeAmount;
    const quantityInput = this._form.elements.quantity;
    quantityInput.disabled = !allowQuantity;
    quantityInput.closest('.field').hidden = !allowQuantity;
    quantityInput.addEventListener('input', () => this._showTotal()); // live total while typing
    this._showTotal();
  }

  // After a successful submit: clear the payment boxes but keep name and ID (same student next time)
  clearPaymentFields() {
    ['amount', 'referenceNumber'].forEach((name) => {
      this._form.elements[name].value = '';
    });
    this._form.elements.quantity.value = '1';
    this._showTotal();
  }

  // The quantity as a whole number 1–MAX, or null if what is typed is not valid
  _quantity(value = this._form.elements.quantity.value) {
    const quantity = Number(value);
    return Number.isInteger(quantity) && quantity >= 1 && quantity <= MAX_QUANTITY ? quantity : null;
  }

  // Fee amount × quantity (from logic.js), or null while the quantity is not valid
  _total() {
    const quantity = this._quantity();
    return quantity === null ? null : expectedTotal(this._feeAmount, quantity);
  }

  // textContent (not innerHTML): the text is built from numbers only, but this is always safe
  _showTotal() {
    const quantity = this._quantity();
    const total = this._total();
    if (total === null) {
      this._totalEl.textContent = `Enter a quantity from 1 to ${MAX_QUANTITY} to see the total.`;
      return;
    }
    const breakdown = quantity > 1 ? ` (${formatPeso(this._feeAmount)} × ${quantity})` : '';
    this._totalEl.textContent = `Total to send: ${formatPeso(total)}${breakdown}`;
  }
}

export default new SubmissionFormView();
