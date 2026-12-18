// FormView.js — shared code for every view that owns a <form>.
//
// IMPORTANT: a form is never re-rendered. Errors and success messages are written only
// into the small status line under the button, so whatever the user typed stays in the
// boxes. The form is cleared only after a successful save (reset()).
//
// A child view must set: _parentElement (the card around the form), _form, _status, _rules
import View from './View.js';
import { validateForm, enableLiveValidation, clearErrors, showFormStatus } from '../validate.js';

export default class FormView extends View {
  _form = null;
  _status = null;
  _rules = {};

  // Publisher–subscriber: the controller passes in a function; the view calls it
  // with the form data, but only after the per-field checks pass.
  addHandlerSubmit(handler) {
    enableLiveValidation(this._form, this._rules);

    this._form.addEventListener('submit', async (event) => {
      event.preventDefault(); // stop the browser from reloading the page
      showFormStatus(this._status, '');
      if (!validateForm(this._form, this._rules)) return;

      // The handler waits for the server. Disable the button meanwhile, so a
      // double-click cannot save the same thing twice.
      const button = this._form.querySelector('[type="submit"]');
      button.disabled = true;
      try {
        await handler(this.getData());
      } finally {
        button.disabled = false; // runs even if the handler failed
      }
    });
  }

  // { title: '...', amount: '150', ... } — every named input, as text
  getData() {
    return Object.fromEntries(new FormData(this._form));
  }

  reset() {
    this._form.reset();
    clearErrors(this._form, this._rules);
  }

  // Overrides View: write into the status line instead of replacing the form
  renderError(message = this._errorMessage) {
    showFormStatus(this._status, message, 'error');
  }

  renderMessage(message = this._message) {
    showFormStatus(this._status, message, 'success');
  }

  // When the whole form makes no sense (e.g. editing a fee that does not exist),
  // use View's normal renderError, which replaces the card with the message.
  renderPageError(message) {
    super.renderError(message);
  }

  // Same, for a calm explanation instead of an error (e.g. "Please log in first")
  renderPageMessage(message) {
    super.renderMessage(message);
  }
}
