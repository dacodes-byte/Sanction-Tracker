// fee-form-page.js — create a new fee, or edit one when the URL is fee-form.html?id=fee-2
import { fees } from './data.js';
import { validateForm, enableLiveValidation } from './validate.js';

const form = document.querySelector('#fee-form');
const status = document.querySelector('#form-status');

// ---------- 1. Edit mode: fill the form with the existing fee ----------
const feeId = new URLSearchParams(window.location.search).get('id');
const feeToEdit = fees.find((fee) => fee.id === feeId);

if (feeToEdit) {
  const { title, description, category, amount, dueDate, penaltyPerDay, penaltyCap } = feeToEdit;

  document.title = 'Edit fee · Sanction Tracker';
  document.querySelector('#form-heading').textContent = 'Edit fee';
  document.querySelector('#submit-button').textContent = 'Save changes';

  form.elements.title.value = title;
  form.elements.description.value = description;
  form.elements.category.value = category;
  form.elements.amount.value = amount;
  form.elements.dueDate.value = dueDate;
  form.elements.penaltyPerDay.value = penaltyPerDay;
  form.elements.penaltyCap.value = penaltyCap;
}

// ---------- 2. Prevalidation rules ----------
// Each rule gets the trimmed value and returns an error message, or '' if OK.
const feeRules = {
  title: (value) => (value.length >= 3 ? '' : 'Enter a title with at least 3 characters.'),
  category: (value) => (value ? '' : 'Choose a category.'),
  description: (value) => (value.length <= 300 ? '' : 'Keep the description under 300 characters.'),
  amount: (value) => (Number(value) > 0 ? '' : 'Enter an amount greater than ₱0.'),
  dueDate: (value) => (value ? '' : 'Pick a due date.'),
  // Optional fields: empty is allowed (treated as 0), negative is not
  penaltyPerDay: (value) => (value === '' || Number(value) >= 0 ? '' : 'Penalty cannot be negative.'),
  penaltyCap: (value) => (value === '' || Number(value) >= 0 ? '' : 'Maximum cannot be negative.'),
};

enableLiveValidation(form, feeRules);

// ---------- 3. Submit ----------
form.addEventListener('submit', (event) => {
  event.preventDefault();
  status.textContent = '';
  status.classList.remove('form-status--success');

  if (!validateForm(form, feeRules)) return;

  // Activity 1: no saving yet (localStorage/model comes in Activity 3).
  const title = form.elements.title.value.trim();
  const action = feeToEdit ? 'updated' : 'posted';
  status.textContent = `“${title}” is ready to be ${action}. (Saving is added in a later version.)`;
  status.classList.add('form-status--success');
});
