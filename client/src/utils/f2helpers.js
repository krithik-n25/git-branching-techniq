// F2 – small display helpers that F1's format.js doesn't have.
import { formatPrice } from './format.js';

/** "9876543210" -> "98765 43210" (display only, the data stays a plain string) */
export function formatPhone(phone) {
  const digits = String(phone ?? '');
  return /^\d{10}$/.test(digits) ? `${digits.slice(0, 5)} ${digits.slice(5)}` : digits;
}

/** price / area, rounded -> "₹4,000 / sq ft" */
export function formatPricePerSqft(price, areaSqft) {
  if (!areaSqft) return '–';
  return `${formatPrice(Math.round(price / areaSqft))} / sq ft`;
}

/** part as a % of whole, 1 decimal -> "2.2%" */
export function formatPercent(part, whole) {
  if (!whole) return '–';
  const pct = (part / whole) * 100;
  return `${pct < 10 ? pct.toFixed(1) : Math.round(pct)}%`;
}

/** 1150 -> "1,150 sq ft" */
export function formatArea(areaSqft) {
  return `${Number(areaSqft).toLocaleString('en-IN')} sq ft`;
}

/** The only valid flat ids per the contract are whole numbers 1–20. */
export function isValidFlatId(id) {
  if (!/^\d+$/.test(String(id))) return false;
  const n = Number(id);
  return n >= 1 && n <= 20;
}
