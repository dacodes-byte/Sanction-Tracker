// HeroView.js — the buttons in the home page hero.
// Data from the controller: the logged-in user, or null.
//   visitor → "Log in" + "Create account" (+ a link down to the fee list)
//   member  → "View my dues" (jumps down to the "Current dues and sanctions" list)
//   officer → "Post a new fee" (+ "See all fees")
// index.html already has the visitor version, so the page works without JavaScript.
import View from './View.js';

class HeroView extends View {
  _parentElement = document.querySelector('#hero-actions');

  _generateMarkup() {
    const user = this._data;
    if (!user) {
      return `
        <a class="btn btn-primary" href="login.html">Log in</a>
        <a class="btn btn-on-dark" href="register.html">Create account</a>
        <a class="hero-link" href="#fees">Just checking? See current dues</a>`;
    }
    if (user.role === 'officer') {
      return `
        <a class="btn btn-primary" href="fee-form.html">Post a new fee</a>
        <a class="btn btn-on-dark" href="#fees">See all fees</a>`;
    }
    return '<a class="btn btn-primary" href="#fees">View my dues</a>';
  }
}

export default new HeroView();
