// HeroView.js — the main button in the home page hero.
// Data from the controller: the logged-in user, or null.
//   officer          → "Post a new fee" (opens the fee form)
//   member / visitor → "View my dues" (jumps down to the "Current dues and sanctions" list)
// index.html already has the "View my dues" version, so the page works without JavaScript.
import View from './View.js';

class HeroView extends View {
  _parentElement = document.querySelector('#hero-actions');

  _generateMarkup() {
    return this._data?.role === 'officer'
      ? '<a class="btn btn-primary" href="fee-form.html">Post a new fee</a>'
      : '<a class="btn btn-primary" href="#fees">View my dues</a>';
  }
}

export default new HeroView();
