// FeeFormView.js — the create / edit fee form.
import FormView from './FormView.js';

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
  }
}

export default new FeeFormView();
