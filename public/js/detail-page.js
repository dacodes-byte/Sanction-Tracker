// detail-page.js — fee detail page: fee info, its payments, and the "Record a payment" form.
import { fees, payments } from './data.js';
import { formatPeso, formatDate } from './format.js';
import { validateForm, enableLiveValidation, clearErrors, showFormStatus } from './validate.js';
import {
  STUDENT_ID_PATTERN,
  groupByStudent,
  summarizeStudent,
  summarizeCollection,
  validatePayment,
} from './logic.js';

// ---------- 1. Which fee? Read ?id=fee-2 from the address bar ----------
const params = new URLSearchParams(window.location.search);
const feeId = params.get('id');
const fee = fees.find((item) => item.id === feeId);
const feePayments = payments.filter((payment) => payment.feeId === feeId);

// logic.js never calls new Date() itself; the page decides what "today" is.
const today = new Date();

// ---------- 2. Small HTML builders ----------
const penaltyText = (penaltyPerDay, penaltyCap) => {
  if (penaltyPerDay <= 0) return 'None';
  const cap = penaltyCap > 0 ? ` (max ${formatPeso(penaltyCap)})` : '';
  return `${formatPeso(penaltyPerDay)}/day${cap}`;
};

// The word is always shown; color is extra. "Paid" also gets a check icon.
const statusBadge = (status) => {
  const icon = status === 'Paid' ? '<span aria-hidden="true">✓</span> ' : '';
  return `<span class="badge badge--${status.toLowerCase()}">${icon}${status}</span>`;
};

// One table row per payment. `student` is that student's summary from logic.js.
// data-label is shown as the column name when the table turns into cards on phones.
const paymentRowHTML = ({ studentName, studentId, amountPaid, paidDate, orNumber }, student) => {
  const penaltyNote = student.penalty > 0
    ? `<span class="cell-note">incl. ${formatPeso(student.penalty)} late penalty</span>`
    : '';

  return `
    <tr>
      <td data-label="Student"><div>${studentName}<span class="cell-note">${studentId}</span></div></td>
      <td data-label="Date paid"><time datetime="${paidDate}">${formatDate(paidDate)}</time></td>
      <td data-label="OR no.">${orNumber}</td>
      <td data-label="Amount paid" class="num">${formatPeso(amountPaid)}</td>
      <td data-label="Balance" class="num"><div>${formatPeso(student.balance)}${penaltyNote}</div></td>
      <td data-label="Status">${statusBadge(student.status)}</td>
    </tr>`;
};

// ---------- 3. Show the fee ----------
const showFee = (fee) => {
  const { id, title, description, category, amount, dueDate, penaltyPerDay, penaltyCap } = fee;

  // These logic.js calls may throw if the data is bad; the caller catches it.
  const { collected, percent, paidCount, studentCount } = summarizeCollection(fee, feePayments, today);

  // Summary for each student: { '2023-01234': { balance, status, ... }, ... }
  const students = {};
  Object.entries(groupByStudent(feePayments)).forEach(([studentId, list]) => {
    students[studentId] = summarizeStudent(fee, list, today);
  });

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

  // Progress bar: how many of the students who paid something are fully paid
  document.querySelector('#fee-progress').value = percent;
  document.querySelector('#progress-label').textContent = studentCount === 0
    ? 'No payments recorded yet'
    : `${paidCount} of ${studentCount} students fully paid (${percent}%)`;

  if (feePayments.length === 0) {
    document.querySelector('#payments-table').hidden = true;
    document.querySelector('#payments-empty').hidden = false;
  } else {
    document.querySelector('#payments-body').innerHTML = feePayments
      .map((payment) => paymentRowHTML(payment, students[payment.studentId]))
      .join('');
  }
};

const showMessage = (heading, text) => {
  document.querySelector('#fee-view').innerHTML = `
    <div class="message" role="alert">
      <h1>${heading}</h1>
      <p>${text}</p>
      <a class="btn btn-primary" href="index.html">Back to all fees</a>
    </div>`;
};

// ---------- 4. Record-payment form ----------
// Step 1 (validate.js): friendly per-field messages under each input.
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
    showFormStatus(status, '');

    if (!validateForm(form, paymentRules)) return;

    // Step 2 (logic.js): the real rules. They throw an Error if anything is wrong.
    try {
      // FormData reads every named input; Object.fromEntries turns it into a plain object
      const payment = validatePayment(Object.fromEntries(new FormData(form)));

      // Preview what this payment would do to the student's balance
      const earlier = feePayments.filter(({ studentId }) => studentId === payment.studentId);
      const { balance, status: newStatus } = summarizeStudent(fee, [...earlier, payment], today);

      showFormStatus(
        status,
        `${formatPeso(payment.amountPaid)} from ${payment.studentName} is valid. ` +
          `After this payment: balance ${formatPeso(balance)}, status ${newStatus}. ` +
          '(Saving is added in a later version.)',
        'success',
      );
      form.reset();
      clearErrors(form, paymentRules);
    } catch (error) {
      showFormStatus(status, error.message, 'error');
    }
  });
};

// ---------- 5. Start ----------
if (!fee) {
  showMessage('Fee not found', 'This fee may have been removed, or the link is incomplete.');
} else {
  try {
    showFee(fee);
    setUpPaymentForm();
  } catch (error) {
    // Bad data (e.g. a negative amount) ends up here instead of breaking the page
    showMessage('Something is wrong with this fee', error.message);
  }
}
