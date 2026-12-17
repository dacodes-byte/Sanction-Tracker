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

// 150 → "₱150.00"
export const formatPeso = (amount) => pesoFormatter.format(amount);

// "2026-09-30" → "Sep 30, 2026"
// Adding "T00:00:00" makes JS read the date in local time. Without it,
// "YYYY-MM-DD" is read as UTC midnight and can show the wrong day.
export const formatDate = (isoDate) => dateFormatter.format(new Date(`${isoDate}T00:00:00`));
