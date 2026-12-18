// FeeDetailView.js — top of the fee page: category, title, description, Edit and Delete.
// Data from the controller: one fee object plus canEdit (true only for the fee's owner).
// Hiding the buttons is only for a clean screen; the server still refuses others (403).
import View from './View.js';
import { escapeHTML } from '../format.js';
import { categoryTagHTML } from './helpers.js';

class FeeDetailView extends View {
  _parentElement = document.querySelector('#fee-header');
  _errorMessage = 'Fee not found. It may have been deleted, or the link is incomplete.';

  render(fee) {
    super.render(fee);
    document.title = `${fee.title} · Sanction Tracker`;
  }

  // Overrides View: when there is no fee there is no title either, so the error
  // gets its own <h1> (every page needs one main heading) and a way back.
  renderError(message = this._errorMessage) {
    document.title = 'Fee unavailable · Sanction Tracker';
    this._clear();
    this._parentElement.insertAdjacentHTML(
      'afterbegin',
      `<div class="message message--error" role="alert">
        <h1>This fee can’t be shown</h1>
        <p>${escapeHTML(message)}</p>
        <a class="btn btn-primary" href="index.html">Back to all fees</a>
      </div>`,
    );
  }

  // Publisher–subscriber: the view only reports "delete was confirmed".
  // What deleting means (model, redirect) is the controller's job.
  addHandlerDelete(handler) {
    // Event delegation: one listener on the parent works even though the button is re-rendered
    this._parentElement.addEventListener('click', (event) => {
      if (!event.target.closest('[data-action="delete-fee"]')) return;
      const ok = window.confirm(`Delete "${this._data.title}" and all its payments? This cannot be undone.`);
      if (ok) handler();
    });
  }

  _generateMarkup() {
    const { id, title, description, category, ownerName, canEdit } = this._data;

    const actions = canEdit
      ? `<div class="actions">
          <a class="btn btn-secondary" href="fee-form.html?id=${encodeURIComponent(id)}">Edit fee</a>
          <button class="btn btn-danger" type="button" data-action="delete-fee">Delete fee</button>
        </div>`
      : '';

    return `
      ${categoryTagHTML(category)}
      <h1>${escapeHTML(title)}</h1>
      ${description ? `<p class="muted">${escapeHTML(description)}</p>` : ''}
      <p class="posted-by">Posted by ${escapeHTML(ownerName)}</p>
      ${actions}`;
  }
}

export default new FeeDetailView();
