// SubmissionListView.js — "Your submissions": the online payments THIS member sent for the fee,
// with their status (Pending, Confirmed, Rejected) and the officer's reason when rejected.
// Data from the controller: an array of submissions (only the member's own; the server filters).
import View from './View.js';
import { formatPeso, formatDateTime, escapeHTML } from '../format.js';
import { statusBadge } from './helpers.js';

class SubmissionListView extends View {
  _parentElement = document.querySelector('#my-submissions');

  _generateMarkup() {
    const heading = '<h3>Your submissions</h3>';
    if (this._data.length === 0) {
      return `${heading}<p class="muted">You have not sent an online payment for this fee yet.</p>`;
    }

    const items = this._data
      .map(({ method, quantity, amount, referenceNumber, status, rejectReason, submittedAt }) => `
        <li class="submission">
          <div class="submission__main">
            <span><strong>${formatPeso(amount)}</strong> by ${escapeHTML(method)}${quantity > 1 ? ` · quantity ${quantity}` : ''}</span>
            <span class="cell-note">Ref. ${escapeHTML(referenceNumber)} · sent ${formatDateTime(submittedAt)}</span>
            ${status === 'Rejected' ? `<p class="submission__reason">Reason: ${escapeHTML(rejectReason)}</p>` : ''}
          </div>
          ${statusBadge(status)}
        </li>`)
      .join('');

    return `${heading}<ul class="submission-list">${items}</ul>`;
  }
}

export default new SubmissionListView();
