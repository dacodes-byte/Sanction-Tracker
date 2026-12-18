// helpers.js — small pieces of markup that more than one view needs.
import { escapeHTML } from '../format.js';

// Category pill, e.g. "Event Fee". Sanctions get a stronger color (the word still says it).
export const categoryTagHTML = (category) => {
  const tagClass = category === 'Sanction' ? 'tag tag--sanction' : 'tag';
  return `<span class="${tagClass}">${escapeHTML(category)}</span>`;
};

// Status badge, e.g. "✓ Paid". The word is always shown (never color alone).
// Works for payment statuses (Paid, Partial, Unpaid, Overdue) and online submissions
// (Pending, Confirmed, Rejected) and fee due statuses (Open, Due soon, Past due); each has a
// badge--… class in style.css ("Due soon" → badge--due-soon).
export const statusBadge = (status) => {
  const icon = status === 'Paid' || status === 'Confirmed' ? '<span aria-hidden="true">✓</span> ' : '';
  return `<span class="badge badge--${status.toLowerCase().replace(/\s+/g, '-')}">${icon}${escapeHTML(status)}</span>`;
};
