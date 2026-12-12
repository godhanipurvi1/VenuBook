export const $ = (selector, root = document) => root.querySelector(selector);

export const esc = value =>
  String(value ?? '').replace(/[&<>"']/g, c => ({
    '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;',
  })[c]);

export const inr = n => '₹' + Number(n).toLocaleString('en-IN');

// Price label: "Free" for zero, otherwise the rupee amount.
export const fmt = n => (Number(n) === 0 ? 'Free' : inr(n));

// Event dates are stored as YYYY-MM-DD (IST).
export const fdate = d => new Date(d + 'T00:00').toLocaleDateString('en-IN', {
  day: 'numeric', month: 'short', year: 'numeric',
});

// Timestamps are epoch milliseconds.
export const fstamp = ms => new Date(ms).toLocaleString('en-IN', {
  day: 'numeric', month: 'short', year: 'numeric', hour: '2-digit', minute: '2-digit',
});

export const plural = (n, word) => `${n} ${word}${n === 1 ? '' : 's'}`;

export function daysTo(date) {
  const diff = Math.ceil((new Date(date + 'T00:00') - new Date(new Date().toDateString())) / 864e5);
  if (diff > 0) return plural(diff, 'day');
  return diff === 0 ? 'Today' : 'Ended';
}