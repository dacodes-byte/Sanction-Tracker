// AccountDetailsView.js — "Where to send" on the fee page: the org's GCash, Maya and bank
// details that the officer typed on the fee form.
// Data from the controller: [{ method: 'GCash', details: '0917 … (Juan)' }, …]
import View from './View.js';
import { escapeHTML } from '../format.js';

class AccountDetailsView extends View {
  _parentElement = document.querySelector('#account-details');

  // The whole "Pay online" section starts hidden (fee.html); show it once there is something to pay to
  showSection() {
    this._parentElement.closest('#online-pay-section').hidden = false;
  }

  _generateMarkup() {
    const rows = this._data
      .map(({ method, details }) => `
        <div class="account-list__item">
          <dt>${escapeHTML(method)}</dt>
          <dd>${escapeHTML(details)}</dd>
        </div>`)
      .join('');

    return `
      <div class="card account-card">
        <h3>Where to send</h3>
        <dl class="account-list">${rows}</dl>
        <p class="hint">Check the name before you send. The org never asks for your PIN or OTP.</p>
      </div>`;
  }
}

export default new AccountDetailsView();
