// format.js — display helpers for money and dates.
// Built once and reused, because creating an Intl formatter is slow-ish.

const pesoFormatter = new Intl.NumberFormat('en-PH', {
  style: 'currency',
  currency: 'PHP',
});

const dateFormatter = new Intl.DateTimeFormat('en-PH', {
  year: 'numeric',
  month: 'short',
  day: 'numeric',
});

// "in 3 days", "tomorrow", "today", "yesterday", "5 days ago" (numeric: 'auto' gives the words)
const relativeFormatter = new Intl.RelativeTimeFormat('en-PH', { numeric: 'auto' });

// Date AND time, in Philippine time (Asia/Manila) whatever the computer's setting
const dateTimeFormatter = new Intl.DateTimeFormat('en-PH', {
  dateStyle: 'medium',
  timeStyle: 'short',
  timeZone: 'Asia/Manila',
});

// 150 → "₱150.00"
export const formatPeso = (amount) => pesoFormatter.format(amount);

// "2026-09-30" → "Sep 30, 2026"
// Adding "T00:00:00" makes JS read the date in local time. Without it,
// "YYYY-MM-DD" is read as UTC midnight and can show the wrong day.
export const formatDate = (isoDate) => dateFormatter.format(new Date(`${isoDate}T00:00:00`));

// 3 → "in 3 days", -1 → "yesterday" (the number of days comes from logic.js daysUntilDue)
export const formatRelativeDays = (days) => relativeFormatter.format(days, 'day');

// "2026-12-18 03:15:00" (what SQLite's datetime('now') saves, in UTC) → "Dec 18, 2026, 11:15 AM"
// "T" and "Z" turn it into a standard UTC time that JavaScript reads correctly.
export const formatDateTime = (sqliteDateTime) =>
  dateTimeFormatter.format(new Date(`${sqliteDateTime.replace(' ', 'T')}Z`));

// Makes user-typed text safe to put inside HTML.
// Without this, a fee titled  <img src=x onerror=alert(1)>  would run as code
// when we insert it with innerHTML. With it, the text is shown as plain text.
const HTML_ESCAPES = { '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' };

export const escapeHTML = (value) => String(value ?? '').replace(/[&<>"']/g, (char) => HTML_ESCAPES[char]);
