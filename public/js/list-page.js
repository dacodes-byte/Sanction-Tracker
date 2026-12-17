// list-page.js — home page: shows every fee as a card.
import { fees, payments } from './data.js';
import { formatPeso, formatDate } from './format.js';
import { summarizeCollection } from './logic.js';

const listEl = document.querySelector('#fee-list');
const countEl = document.querySelector('#fee-count');
const today = new Date();

// Build the HTML for one card.
// Destructuring pulls out only the fields we need from the fee object.
const feeCardHTML = (fee) => {
  const { id, title, category, amount, dueDate } = fee;
  const tagClass = category === 'Sanction' ? 'tag tag--sanction' : 'tag';

  // summarizeCollection (logic.js) throws if the fee or its payments are invalid
  const feePayments = payments.filter((payment) => payment.feeId === id);
  const { paidCount, studentCount } = summarizeCollection(fee, feePayments, today);
  const paidText = studentCount === 0 ? 'None yet' : `${paidCount} of ${studentCount}`;

  return `
    <li class="card fee-card">
      <span class="${tagClass}">${category}</span>
      <h3 class="fee-card__title"><a href="fee.html?id=${id}">${title}</a></h3>
      <p class="amount">${formatPeso(amount)}</p>
      <dl class="meta">
        <div><dt>Due</dt><dd><time datetime="${dueDate}">${formatDate(dueDate)}</time></dd></div>
        <div><dt>Fully paid</dt><dd>${paidText}</dd></div>
      </dl>
    </li>`;
};

try {
  // map() turns each fee into an HTML string, join('') glues them together.
  listEl.innerHTML = fees.map(feeCardHTML).join('');
  countEl.textContent = `${fees.length} fees posted`;
} catch (error) {
  // One bad fee in the data should show a message, not a blank page
  listEl.outerHTML = `<p class="message" role="alert">Could not show the fees: ${error.message}</p>`;
}
