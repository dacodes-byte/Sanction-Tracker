// fee-form-page.js — create a new fee, or edit one when the URL is fee-form.html?id=fee-2
import { fees } from './data.js';
import { formatPeso, formatDate } from './format.js';
import { validateForm, enableLiveValidation, showFormStatus } from './validate.js';
import { validateFee } from './logic.js';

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

// ---------- 2. Step 1: friendly per-field messages (validate.js) ----------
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

// ---------- 3. Submit: Step 2, the real rules (logic.js) inside try/catch ----------
form.addEventListener('submit', (event) => {
  event.preventDefault();
  showFormStatus(status, '');

  if (!validateForm(form, feeRules)) return;

  try {
    // validateFee throws an Error if anything is wrong, or returns clean data (real numbers)
    const fee = validateFee(Object.fromEntries(new FormData(form)));
    const action = feeToEdit ? 'updated' : 'posted';

    // Activity 2: still no saving (localStorage/model comes in Activity 3).
    showFormStatus(
      status,
      `“${fee.title}” (${formatPeso(fee.amount)}, due ${formatDate(fee.dueDate)}) ` +
        `is ready to be ${action}. (Saving is added in a later version.)`,
      'success',
    );
  } catch (error) {
    showFormStatus(status, error.message, 'error');
  }
});
