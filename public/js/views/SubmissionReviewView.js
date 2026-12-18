// SubmissionReviewView.js — "Online payments to check", seen only by the officer who owns the fee.
// Each Pending submission has a small form: Confirm (with the OR number the officer issues)
// or Reject (with a reason). Data from the controller: an array of submissions.
import View from './View.js';
import { formatPeso, formatDateTime, escapeHTML } from '../format.js';
import { statusBadge } from './helpers.js';
import { showFormStatus } from '../validate.js';

class SubmissionReviewView extends View {
  _parentElement = document.querySelector('#review-section');

  // Publisher–subscriber: report (submissionId, 'confirm' | 'reject', { orNumber, reason }).
  // Event delegation: one listener handles every row's form, also rows added later.
  addHandlerReview(handler) {
    this._parentElement.addEventListener('submit', async (event) => {
      const form = event.target.closest('.review-form');
      if (!form) return;
      event.preventDefault();

      // event.submitter = the button that was clicked (Confirm or Reject)
      const action = event.submitter?.value;
      const buttons = form.querySelectorAll('button');
      buttons.forEach((button) => (button.disabled = true)); // no double clicks while we wait
      try {
        await handler(Number(form.dataset.submissionId), action, Object.fromEntries(new FormData(form)));
      } finally {
        buttons.forEach((button) => (button.disabled = false)); // the form may be gone by now; harmless
      }
    });
  }

  // Show a problem under ONE row only; what the officer typed in other rows stays
  renderRowError(id, message) {
    const status = this._parentElement.querySelector(`[data-submission-id="${id}"] .form-status`);
    showFormStatus(status, message, 'error');
  }

  // Targeted update: swap just the reviewed row (now without a form) and the pending count
  replaceRow(submission) {
    this._data = this._data.map((old) => (old.id === submission.id ? submission : old));
    const row = this._parentElement.querySelector(`li[data-submission-id="${submission.id}"]`);
    row.outerHTML = this._generateItem(submission);
    this._parentElement.querySelector('#review-count').textContent = this._countText();
    // The focused button was removed with the old row; move focus to the new row (keyboard users)
    this._parentElement.querySelector(`li[data-submission-id="${submission.id}"]`).focus();
  }

  _countText() {
    const pending = this._data.filter(({ status }) => status === 'Pending').length;
    return pending === 1 ? '1 payment is waiting for you to check.' : `${pending} payments are waiting for you to check.`;
  }

  _generateMarkup() {
    const heading = '<h2 id="review-heading">Online payments to check</h2>';
    if (this._data.length === 0) {
      return `${heading}<p class="muted">No online payments for this fee yet. Members see your account details on this page.</p>`;
    }

    // Pending first (they need action), then the ones already checked; the server sends newest first
    const sorted = [...this._data].sort((a, b) => (a.status === 'Pending' ? 0 : 1) - (b.status === 'Pending' ? 0 : 1));
    return `
      ${heading}
      <p class="muted" id="review-count">${this._countText()}</p>
      <p class="hint">Open your GCash, Maya or bank app and find the reference number before you confirm.</p>
      <ul class="submission-list">${sorted.map((submission) => this._generateItem(submission)).join('')}</ul>`;
  }

  _generateItem(submission) {
    const { id, studentName, studentId, method, quantity, amount, referenceNumber, status, rejectReason, submittedAt } = submission;
    const ref = escapeHTML(referenceNumber);

    let action;
    if (status === 'Pending') {
      // Ids include the submission id, so every label points to the right input
      action = `
        <form class="review-form" data-submission-id="${id}" novalidate>
          <div class="field">
            <label for="or-${id}">OR number to issue</label>
            <input id="or-${id}" name="orNumber" type="text" maxlength="30" autocomplete="off">
          </div>
          <button class="btn btn-primary" type="submit" value="confirm">Confirm</button>
          <div class="field">
            <label for="reason-${id}">Reason (only if rejecting)</label>
            <input id="reason-${id}" name="reason" type="text" maxlength="200" autocomplete="off">
          </div>
          <button class="btn btn-danger" type="submit" value="reject" aria-label="Reject reference ${ref}">Reject</button>
          <p class="form-status" role="status" aria-live="polite"></p>
        </form>`;
    } else if (status === 'Rejected') {
      action = `<p class="submission__reason">Reason: ${escapeHTML(rejectReason)}</p>`;
    } else {
      action = '<p class="muted submission__note">Recorded in the payments table.</p>';
    }

    return `
      <li class="submission submission--review" data-submission-id="${id}" tabindex="-1">
        <div class="submission__main">
          <strong>${escapeHTML(studentName)}</strong> <span class="cell-note">${escapeHTML(studentId)}</span>
          <span>${formatPeso(amount)} by ${escapeHTML(method)} · Ref. <strong>${ref}</strong></span>
          <span>Quantity: <strong>${quantity}</strong>${quantity > 1 ? ` (${formatPeso(amount / quantity)} each)` : ''}</span>
          <span class="cell-note">Sent ${formatDateTime(submittedAt)}</span>
        </div>
        ${statusBadge(status)}
        ${action}
      </li>`;
  }
}

export default new SubmissionReviewView();
