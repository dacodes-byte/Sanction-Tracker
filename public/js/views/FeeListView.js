// FeeListView.js — the fee cards on the home page.
// Data from the controller: an array of fees, each with paidCount and studentCount added.
import View from './View.js';
import { formatPeso, formatDate, escapeHTML } from '../format.js';

class FeeListView extends View {
  _parentElement = document.querySelector('#fee-list');
  _countElement = document.querySelector('#fee-count');
  _errorMessage = 'Could not load the fees. Please refresh the page.';

  render(fees) {
    super.render(fees);
    this._countElement.textContent = `${fees.length} ${fees.length === 1 ? 'fee' : 'fees'} posted`;
  }

  _generateMarkup() {
    if (this._data.length === 0) {
      return `
        <li class="message">
          <p>Wala pang fees. No dues or sanctions posted yet.</p>
          <a class="btn btn-primary" href="fee-form.html">Post the first fee</a>
        </li>`;
    }
    return this._data.map((fee) => this._generateCard(fee)).join('');
  }

  // escapeHTML on everything a user typed (title, category); numbers and dates are formatted by us
  _generateCard({ id, title, category, amount, dueDate, paidCount, studentCount }) {
    const tagClass = category === 'Sanction' ? 'tag tag--sanction' : 'tag';
    const paidText = studentCount === 0 ? 'None yet' : `${paidCount} of ${studentCount}`;

    return `
      <li class="card fee-card">
        <span class="${tagClass}">${escapeHTML(category)}</span>
        <h3 class="fee-card__title"><a href="fee.html?id=${encodeURIComponent(id)}">${escapeHTML(title)}</a></h3>
        <p class="amount">${formatPeso(amount)}</p>
        <dl class="meta">
          <div><dt>Due</dt><dd><time datetime="${escapeHTML(dueDate)}">${formatDate(dueDate)}</time></dd></div>
          <div><dt>Fully paid</dt><dd>${paidText}</dd></div>
        </dl>
      </li>`;
  }
}

// One shared instance: every file that imports this gets the same view object
export default new FeeListView();
