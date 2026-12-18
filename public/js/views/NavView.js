// NavView.js — the links in the dark header, which depend on who is logged in.
// Data from the controller: the logged-in user, or null.
//
//   logged out → Fees · Log in · Register
//   member     → Fees · (name) · Log out
//   officer    → Fees · New fee · (name) · Log out
//
// Every page's HTML already has the logged-out menu (no "New fee"), so the links still work
// without JavaScript and officer-only links are never shown to visitors.
import View from './View.js';
import { escapeHTML } from '../format.js';

class NavView extends View {
  _parentElement = document.querySelector('.nav-list');

  // Publisher–subscriber: report "the user clicked Log out"
  addHandlerLogout(handler) {
    this._parentElement.addEventListener('click', (event) => {
      if (event.target.closest('[data-action="logout"]')) handler();
    });
  }

  // aria-current="page" marks the link of the page we are on (and gets the orange underline)
  _link(href, text) {
    const path = window.location.pathname;
    const isCurrent = path.endsWith(`/${href}`) || (href === 'index.html' && path.endsWith('/'));
    return `<li><a href="${href}"${isCurrent ? ' aria-current="page"' : ''}>${text}</a></li>`;
  }

  _generateMarkup() {
    const user = this._data;

    if (!user) {
      return this._link('index.html', 'Fees') + this._link('login.html', 'Log in') + this._link('register.html', 'Register');
    }

    return `
      ${this._link('index.html', 'Fees')}
      ${user.role === 'officer' ? this._link('fee-form.html', 'New fee') : ''}
      <li class="nav-user"><span class="visually-hidden">Logged in as </span>${escapeHTML(user.name)}</li>
      <li><button class="nav-button" type="button" data-action="logout">Log out</button></li>`;
  }
}

export default new NavView();
