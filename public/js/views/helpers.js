// helpers.js — small pieces of markup that more than one view needs.
import { escapeHTML } from '../format.js';

// Category pill, e.g. "Event Fee". Sanctions get a stronger color (the word still says it).
export const categoryTagHTML = (category) => {
  const tagClass = category === 'Sanction' ? 'tag tag--sanction' : 'tag';
  return `<span class="${tagClass}">${escapeHTML(category)}</span>`;
};
