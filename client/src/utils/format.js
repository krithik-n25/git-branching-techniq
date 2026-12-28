const priceFormatter = new Intl.NumberFormat('en-IN');

const dateFormatter = new Intl.DateTimeFormat('en-IN', {
  day: 'numeric',
  month: 'short',
  year: 'numeric',
  hour: 'numeric',
  minute: '2-digit',
  hour12: true,
});

/** formatPrice(4500000) -> "₹45,00,000" */
export function formatPrice(amount) {
  const value = Number(amount);
  if (!Number.isFinite(value)) return '–';
  return `₹${priceFormatter.format(value)}`;
}

/** formatDate("2026-12-30T11:20:00Z") -> "30 Dec 2026, 4:50 pm" (local time) */
export function formatDate(isoString) {
  const date = new Date(isoString);
  if (Number.isNaN(date.getTime())) return '–';
  return dateFormatter.format(date).replace(/\b(AM|PM)\b/, (m) => m.toLowerCase());
}

/** formatLakh(4500000) -> "₹45 L" (short form for compact UI) */
export function formatLakh(amount) {
  const value = Number(amount);
  if (!Number.isFinite(value)) return '–';
  const lakh = value / 100000;
  return `₹${Number.isInteger(lakh) ? lakh : lakh.toFixed(1)} L`;
}
