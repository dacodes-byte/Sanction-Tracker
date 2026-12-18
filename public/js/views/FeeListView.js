// FeeListView.js — the fee cards on the home page.
// Data from the controller: { fees, canPost }. Each fee has paidCount and studentCount added;
// canPost (officers only) shows the "Post the first fee" button when the list is empty.
// Each fee also has dueStatus ("Open" | "Due soon" | "Past due") and daysLeft from logic.js.
import View from './View.js';
import { formatPeso, formatDate, formatRelativeDays, escapeHTML } from '../format.js';
import { categoryTagHTML, statusBadge } from './helpers.js';

class FeeListView extends View {
  _parentElement = document.querySelector('#fee-list');
  _countElement = document.querySelector('#fee-count');
  _errorMessage = 'Could not load the fees. Please refresh the page.';

  render(data) {
    super.render(data);
    const { fees } = data;
    this._countElement.textContent = `${fees.length} ${fees.length === 1 ? 'fee' : 'fees'} posted`;
  }

  _generateMarkup() {
    const { fees, canPost } = this._data;
    if (fees.length === 0) {
      return `
        <li class="message">
          <p>Wala pang fees. No dues or sanctions posted yet.</p>
          ${canPost ? '<a class="btn btn-primary" href="fee-form.html">Post the first fee</a>' : ''}
        </li>`;
    }
    return fees.map((fee) => this._generateCard(fee)).join('');
  }

  // escapeHTML on everything a user typed (title; category inside categoryTagHTML).
  // Numbers and dates are formatted by us.
  _generateCard({ id, title, category, amount, dueDate, paidCount, studentCount, dueStatus, daysLeft }) {
    const paidText = studentCount === 0 ? 'None yet' : `${paidCount} of ${studentCount}`;

    return `
      <li class="card fee-card">
        <div class="fee-card__top">
          ${categoryTagHTML(category)}
          ${statusBadge(dueStatus)}
        </div>
        <h3 class="fee-card__title"><a href="fee.html?id=${encodeURIComponent(id)}">${escapeHTML(title)}</a></h3>
        <p class="amount">${formatPeso(amount)}</p>
        <dl class="meta">
          <div>
            <dt>Due</dt>
            <dd><time datetime="${escapeHTML(dueDate)}">${formatDate(dueDate)}</time>
              <span class="fee-card__when">${formatRelativeDays(daysLeft)}</span></dd>
          </div>
          <div><dt>Fully paid</dt><dd>${paidText}</dd></div>
        </dl>
      </li>`;
  }
}

// One shared instance: every file that imports this gets the same view object
export default new FeeListView();
