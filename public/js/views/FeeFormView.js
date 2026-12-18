// FeeFormView.js — the create / edit fee form.
import FormView from './FormView.js';
import { QUANTITY_CATEGORIES } from '../logic.js';

class FeeFormView extends FormView {
  _parentElement = document.querySelector('#fee-form-card');
  _form = document.querySelector('#fee-form');
  _status = document.querySelector('#form-status');

  // Friendly per-field messages. The real rules run again in logic.js (validateFee).
  _rules = {
    title: (value) => (value.length >= 3 ? '' : 'Enter a title with at least 3 characters.'),
    category: (value) => (value ? '' : 'Choose a category.'),
    description: (value) => (value.length <= 300 ? '' : 'Keep the description under 300 characters.'),
    amount: (value) => (Number(value) > 0 ? '' : 'Enter an amount greater than ₱0.'),
    dueDate: (value) => (value ? '' : 'Pick a due date.'),
    // Optional fields: empty is allowed (treated as 0), negative is not
    penaltyPerDay: (value) => (value === '' || Number(value) >= 0 ? '' : 'Penalty cannot be negative.'),
    penaltyCap: (value) => (value === '' || Number(value) >= 0 ? '' : 'Maximum cannot be negative.'),
  };

  // Edit mode: change the wording and put the fee's current values in the boxes.
  // Setting .value (not innerHTML) is always safe, so no escaping is needed here.
  showEditMode(fee) {
    document.title = 'Edit fee · Sanction Tracker';
    this._parentElement.querySelector('#form-heading').textContent = 'Edit fee';
    this._form.querySelector('#submit-button').textContent = 'Save changes';

    const fields = ['title', 'description', 'category', 'amount', 'dueDate', 'penaltyPerDay', 'penaltyCap',
      'gcashAccount', 'mayaAccount', 'bankAccount'];
    fields.forEach((name) => {
      this._form.elements[name].value = fee[name];
    });
    this._form.elements.allowQuantity.checked = fee.allowQuantity; // a checkbox uses .checked, not .value
    this._syncQuantityBox();
  }

  // "Allow quantity" only makes sense for item fees. When another category is chosen, untick and
  // disable the box (a disabled box is not sent with the form, so the fee is saved as quantity 1).
  enableQuantityToggle() {
    this._form.elements.category.addEventListener('change', () => this._syncQuantityBox());
    this._syncQuantityBox();
  }

  _syncQuantityBox() {
    const box = this._form.elements.allowQuantity;
    const allowed = QUANTITY_CATEGORIES.includes(this._form.elements.category.value);
    box.disabled = !allowed;
    if (!allowed) box.checked = false;
  }
}

export default new FeeFormView();
