// SummaryView.js — the big numbers and the progress bar on the fee page.
// Data from the controller: { fee, collected, percent, paidCount, studentCount, dueStatus, daysLeft }
//
// The controller calls update() (not render()) after every payment change, so only the
// numbers that changed are touched. Keep the markup "one value per element" so update()
// can swap text safely.
import View from './View.js';
import { formatPeso, formatDate, formatRelativeDays, escapeHTML } from '../format.js';
import { statusBadge } from './helpers.js';

const penaltyText = (penaltyPerDay, penaltyCap) => {
  if (penaltyPerDay <= 0) return 'None';
  const cap = penaltyCap > 0 ? ` (max ${formatPeso(penaltyCap)})` : '';
  return `${formatPeso(penaltyPerDay)}/day${cap}`;
};

class SummaryView extends View {
  _parentElement = document.querySelector('#fee-summary');

  _generateMarkup() {
    const { fee, collected, percent, paidCount, studentCount, dueStatus, daysLeft } = this._data;
    const progressText = studentCount === 0
      ? 'No payments recorded yet'
      : `${paidCount} of ${studentCount} students fully paid (${percent}%)`;

    return `
      <dl class="stats">
        <div class="stat"><dt>Amount per member</dt><dd>${formatPeso(fee.amount)}</dd></div>
        <div class="stat">
          <dt>Due date</dt>
          <dd>
            <time datetime="${escapeHTML(fee.dueDate)}">${formatDate(fee.dueDate)}</time>
            <span class="stat__note">${statusBadge(dueStatus)} <span>${formatRelativeDays(daysLeft)}</span></span>
          </dd>
        </div>
        <div class="stat stat--accent"><dt>Collected so far</dt><dd>${formatPeso(collected)}</dd></div>
        <div class="stat"><dt>Late penalty</dt><dd>${penaltyText(fee.penaltyPerDay, fee.penaltyCap)}</dd></div>
      </dl>
      <div class="progress-block">
        <label for="fee-progress">${progressText}</label>
        <progress id="fee-progress" max="100" value="${percent}">${percent}%</progress>
      </div>`;
  }
}

export default new SummaryView();
