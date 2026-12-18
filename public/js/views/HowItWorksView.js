// HowItWorksView.js — the "How it works" steps on the home page.
// The steps are fixed text in index.html, for first-time visitors.
// The controller calls hide() once someone is logged in (they already know how it works).
import View from './View.js';

class HowItWorksView extends View {
  _parentElement = document.querySelector('#how-it-works');
}

export default new HowItWorksView();
