// HomeSummaryView.js — small summary cards above the fee list, for logged-in users only.
// Data from the controller: { name, isOfficer, total, dueSoon, pastDue, mine }
// (the numbers come from logic.js summarizeFees).
import View from './View.js';
import { escapeHTML } from '../format.js';

class HomeSummaryView extends View {
  _parentElement = document.querySelector('#home-summary');

  _generateMarkup() {
    const { name, isOfficer, total, dueSoon, pastDue, mine } = this._data;
    // Officers also see how many of the fees are theirs
    const mineCard = isOfficer ? this._card('Posted by you', mine) : '';

    return `
      <h2 id="summary-heading" class="summary-heading">Hi, ${escapeHTML(name)}! Here is the overview.</h2>
      <dl class="stats stats--home">
        ${this._card('Fees posted', total)}
        ${this._card('Due soon (7 days)', dueSoon, dueSoon > 0)}
        ${this._card('Past due date', pastDue)}
        ${mineCard}
      </dl>`;
  }

  // accent = draw attention (orange-ink number) when something is due soon
  _card(label, value, accent = false) {
    return `
      <div class="stat${accent ? ' stat--accent' : ''}">
        <dt>${label}</dt>
        <dd>${value}</dd>
      </div>`;
  }
}

export default new HomeSummaryView();
