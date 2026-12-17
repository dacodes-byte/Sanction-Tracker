// list-page.js — home page: shows every fee as a card.
import { fees, payments } from './data.js';
import { formatPeso, formatDate } from './format.js';

const listEl = document.querySelector('#fee-list');
const countEl = document.querySelector('#fee-count');

// How many payments were recorded for one fee
const countPayments = (feeId) => payments.filter((payment) => payment.feeId === feeId).length;

// Build the HTML for one card.
// The parameter uses destructuring: we pull out only the fields we need from the fee object.
const feeCardHTML = ({ id, title, category, amount, dueDate }) => {
  const tagClass = category === 'Sanction' ? 'tag tag--sanction' : 'tag';

  return `
    <li class="card fee-card">
      <span class="${tagClass}">${category}</span>
      <h3 class="fee-card__title"><a href="fee.html?id=${id}">${title}</a></h3>
      <p class="amount">${formatPeso(amount)}</p>
      <dl class="meta">
        <div><dt>Due</dt><dd><time datetime="${dueDate}">${formatDate(dueDate)}</time></dd></div>
        <div><dt>Payments</dt><dd>${countPayments(id)}</dd></div>
      </dl>
    </li>`;
};

// map() turns each fee into an HTML string, join('') glues them together.
listEl.innerHTML = fees.map(feeCardHTML).join('');
countEl.textContent = `${fees.length} fees posted`;
