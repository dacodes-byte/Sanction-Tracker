// detail-page.js — fee detail page: fee info, its payments, and the "Record a payment" form.
import { fees, payments } from './data.js';
import { formatPeso, formatDate } from './format.js';
import { validateForm, enableLiveValidation, clearErrors, STUDENT_ID_PATTERN } from './validate.js';

// ---------- 1. Which fee? Read ?id=fee-2 from the address bar ----------
const params = new URLSearchParams(window.location.search);
const feeId = params.get('id');
const fee = fees.find((item) => item.id === feeId);

// ---------- 2. Show the fee and its payments ----------
const penaltyText = (penaltyPerDay, penaltyCap) => {
  if (penaltyPerDay <= 0) return 'None';
  const cap = penaltyCap > 0 ? ` (max ${formatPeso(penaltyCap)})` : '';
  return `${formatPeso(penaltyPerDay)}/day${cap}`;
};

// Activity 1 keeps this simple: paid in full = "Paid", otherwise "Partial".
// (The full status rules — Unpaid, Overdue — come in Activity 2's logic.js.)
const statusBadge = (amountPaid, amountDue) =>
  amountPaid >= amountDue
    ? '<span class="badge badge--paid"><span aria-hidden="true">✓</span> Paid</span>'
    : '<span class="badge badge--partial">Partial</span>';

// data-label is shown as the column name when the table turns into cards on phones (see CSS)
const paymentRowHTML = ({ studentName, studentId, amountPaid, paidDate, orNumber }, amountDue) => `
  <tr>
    <td data-label="Student">${studentName}</td>
    <td data-label="Student ID">${studentId}</td>
    <td data-label="Amount paid" class="num">${formatPeso(amountPaid)}</td>
    <td data-label="Date paid"><time datetime="${paidDate}">${formatDate(paidDate)}</time></td>
    <td data-label="OR no.">${orNumber}</td>
    <td data-label="Status">${statusBadge(amountPaid, amountDue)}</td>
  </tr>`;

const showFee = ({ id, title, description, category, amount, dueDate, penaltyPerDay, penaltyCap }) => {
  const feePayments = payments.filter((payment) => payment.feeId === id);
  // reduce() adds up every amountPaid, starting from 0
  const collected = feePayments.reduce((sum, payment) => sum + payment.amountPaid, 0);

  document.title = `${title} · Sanction Tracker`;
  document.querySelector('#fee-title').textContent = title;
  document.querySelector('#fee-description').textContent = description;
  document.querySelector('#fee-amount').textContent = formatPeso(amount);
  document.querySelector('#fee-due').textContent = formatDate(dueDate);
  document.querySelector('#fee-collected').textContent = formatPeso(collected);
  document.querySelector('#fee-penalty').textContent = penaltyText(penaltyPerDay, penaltyCap);
  document.querySelector('#edit-link').href = `fee-form.html?id=${id}`;

  const categoryEl = document.querySelector('#fee-category');
  categoryEl.textContent = category;
  if (category === 'Sanction') categoryEl.classList.add('tag--sanction');

  if (feePayments.length === 0) {
    document.querySelector('#payments-table').hidden = true;
    document.querySelector('#payments-empty').hidden = false;
  } else {
    document.querySelector('#payments-body').innerHTML = feePayments
      .map((payment) => paymentRowHTML(payment, amount))
      .join('');
  }
};

const showNotFound = () => {
  document.title = 'Fee not found · Sanction Tracker';
  document.querySelector('#fee-view').innerHTML = `
    <div class="message">
      <h1>Fee not found</h1>
      <p>This fee may have been removed, or the link is incomplete.</p>
      <a class="btn btn-primary" href="index.html">Back to all fees</a>
    </div>`;
};

// ---------- 3. Record-payment form prevalidation ----------
// Each rule returns an error message, or '' when the value is fine.
const paymentRules = {
  studentName: (value) => (value.length < 2 ? 'Enter the student’s full name.' : ''),
  studentId: (value) =>
    STUDENT_ID_PATTERN.test(value) ? '' : 'Use the format YYYY-NNNNN, e.g. 2023-01234.',
  // Number('') and Number('abc') are not > 0, so one check covers empty, text and zero/negative
  amountPaid: (value) => (Number(value) > 0 ? '' : 'Enter an amount greater than ₱0.'),
  paidDate: (value) => (value ? '' : 'Pick the date on the receipt.'),
  orNumber: (value) => (value ? '' : 'Enter the OR number from the receipt.'),
};

const setUpPaymentForm = () => {
  const form = document.querySelector('#payment-form');
  const status = document.querySelector('#payment-status');

  enableLiveValidation(form, paymentRules);

  form.addEventListener('submit', (event) => {
    event.preventDefault(); // stop the browser from reloading the page
    status.textContent = '';
    status.classList.remove('form-status--success');

    if (!validateForm(form, paymentRules)) return;

    // Activity 1: no saving yet (that comes with the model in Activity 3).
    const studentName = form.elements.studentName.value.trim();
    status.textContent = `Payment for ${studentName} looks complete. (Saving is added in a later version.)`;
    status.classList.add('form-status--success');
    form.reset();
    clearErrors(form, paymentRules);
  });
};

// ---------- 4. Start ----------
if (fee) {
  showFee(fee);
  setUpPaymentForm();
} else {
  showNotFound();
}
