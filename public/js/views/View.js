// View.js — the parent class of every view.
//
// A child view must set:
//   _parentElement      the element this view draws into
//   _generateMarkup()   returns the HTML string for this._data
// and then gets render, update, renderSpinner, renderError, renderMessage and hide for free.
//
// Views NEVER import the model. They get data from the controller, and they report
// user actions back through addHandler...(handler) methods (publisher–subscriber).
import { escapeHTML } from '../format.js';

export default class View {
  _parentElement = null;
  _data = null;
  _errorMessage = 'Something went wrong. Please try again.';
  _message = '';

  // Replace everything inside the parent with fresh markup
  render(data) {
    this._data = data;
    this._clear();
    this._parentElement.insertAdjacentHTML('afterbegin', this._generateMarkup());
  }

  // Targeted update: only change the text and attributes that are different.
  // Nothing is re-created, so focus, scroll position and typed input stay as they are.
  update(data) {
    this._data = data;

    // Build the new markup off-screen, as real DOM nodes we can compare
    const newDOM = document.createRange().createContextualFragment(this._generateMarkup());
    const newElements = Array.from(newDOM.querySelectorAll('*'));
    const currentElements = Array.from(this._parentElement.querySelectorAll('*'));

    // Different structure (e.g. nothing drawn yet): there is nothing to compare, so draw it all
    if (newElements.length !== currentElements.length) {
      this._parentElement.replaceChildren(newDOM);
      return;
    }

    newElements.forEach((newEl, i) => {
      const currentEl = currentElements[i];
      if (newEl.isEqualNode(currentEl)) return; // identical → leave it alone

      // Text: only on "leaf" elements (no child elements), so we never wipe out children
      if (newEl.children.length === 0 && newEl.textContent !== currentEl.textContent) {
        currentEl.textContent = newEl.textContent;
      }
      // Attributes: copy over any that changed (e.g. a progress bar's value)
      Array.from(newEl.attributes).forEach(({ name, value }) => {
        if (currentEl.getAttribute(name) !== value) currentEl.setAttribute(name, value);
      });
    });
  }

  renderSpinner() {
    this._clear();
    this._parentElement.insertAdjacentHTML(
      'afterbegin',
      '<div class="spinner" role="status"><span class="visually-hidden">Loading…</span></div>',
    );
  }

  // role="alert" makes screen readers announce the message right away
  renderError(message = this._errorMessage) {
    this._clear();
    this._parentElement.insertAdjacentHTML(
      'afterbegin',
      `<div class="message message--error" role="alert"><p>${escapeHTML(message)}</p></div>`,
    );
  }

  renderMessage(message = this._message) {
    this._clear();
    this._parentElement.insertAdjacentHTML(
      'afterbegin',
      `<div class="message" role="status"><p>${escapeHTML(message)}</p></div>`,
    );
  }

  hide() {
    this._parentElement.hidden = true;
  }

  show() {
    this._parentElement.hidden = false;
  }

  _clear() {
    this._parentElement.innerHTML = '';
  }
}
