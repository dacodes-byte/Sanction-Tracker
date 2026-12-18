// PaymentListView.js — the "Payments recorded" table on the fee page.
// Data from the controller: { payments, canEdit }. Each payment has a `student` summary
// ({ balance, penalty, status }) worked out by logic.js. Delete buttons only when canEdit.
import View from './View.js';
import { formatPeso, formatDate, escapeHTML } from '../format.js';

// The word is always shown; color is extra. "Paid" also gets a check icon.
const statusBadge = (status) => {
  const icon = status === 'Paid' ? '<span aria-hidden="true">✓</span> ' : '';
  return `<span class="badge badge--${status.toLowerCase()}">${icon}${status}</span>`;
};

class PaymentListView extends View {
  _parentElement = document.querySelector('#payment-list-section');

  // Publisher–subscriber: report which payment the user confirmed to delete
  addHandlerDelete(handler) {
    // Event delegation: one listener on the section handles every row's button,
    // including rows added later
    this._parentElement.addEventListener('click', async (event) => {
      const button = event.target.closest('[data-delete-payment]');
      if (!button) return;
      const ok = window.confirm(`Delete this payment (${button.dataset.orNumber})? This cannot be undone.`);
      if (!ok) return;
      // Wait until the server answered and the table was redrawn...
      await handler(button.dataset.deletePayment);
      // ...then move focus: the clicked button no longer exists, so keyboard focus would
      // fall back to the top of the page. Move it to the table heading instead.
      this._parentElement.querySelector('#payments-heading')?.focus();
    });
  }

  _generateMarkup() {
    // tabindex="-1": not in the Tab order, but focus() can move to it (see addHandlerDelete)
    const heading = `<h2 id="payments-heading" tabindex="-1">Payments recorded</h2>`;

    const { payments, canEdit } = this._data;

    if (payments.length === 0) {
      return `${heading}<p class="message">Wala pang nagbayad. No payments recorded yet.</p>`;
    }

    return `
      ${heading}
      <table class="payments-table">
        <caption class="visually-hidden">Students who have paid this fee</caption>
        <thead>
          <tr>
            <th scope="col">Student</th>
            <th scope="col">Receipt</th>
            <th scope="col" class="num">Amount paid</th>
            <th scope="col" class="num">Balance</th>
            <th scope="col">Status</th>
            ${canEdit ? '<th scope="col"><span class="visually-hidden">Actions</span></th>' : ''}
          </tr>
        </thead>
        <tbody>${payments.map((payment) => this._generateRow(payment, canEdit)).join('')}</tbody>
      </table>`;
  }

  // data-label is shown as the column name when the table turns into cards on phones
  _generateRow({ id, studentName, studentId, amountPaid, paidDate, orNumber, student }, canEdit) {
    const penaltyNote = student.penalty > 0
      ? `<span class="cell-note">incl. ${formatPeso(student.penalty)} late penalty</span>`
      : '';
    const name = escapeHTML(studentName);
    const or = escapeHTML(orNumber);

    return `
      <tr>
        <td data-label="Student"><div>${name}<span class="cell-note">${escapeHTML(studentId)}</span></div></td>
        <td data-label="Receipt"><div>${or}<time class="cell-note" datetime="${escapeHTML(paidDate)}">${formatDate(paidDate)}</time></div></td>
        <td data-label="Amount paid" class="num">${formatPeso(amountPaid)}</td>
        <td data-label="Balance" class="num"><div>${formatPeso(student.balance)}${penaltyNote}</div></td>
        <td data-label="Status">${statusBadge(student.status)}</td>
        ${canEdit ? `<td data-label="">
          <button class="btn-link" type="button" data-delete-payment="${escapeHTML(id)}"
                  data-or-number="${or}" aria-label="Delete payment ${or} from ${name}">Delete</button>
        </td>` : ''}
      </tr>`;
  }
}

export default new PaymentListView();
