// F2 – booking form validation.
// Pure functions: each takes a raw input value and returns an error message
// string, or '' when the value is valid. Easy to test and to explain.

export const NAME_MIN = 2;
export const NAME_MAX = 60;
export const TOKEN_MIN = 10000;

/** Buyer name: required, 2–60 chars, letters / spaces / dots only. */
export function validateBuyerName(value) {
  const name = String(value ?? '').trim();
  if (!name) return "Please enter the buyer's name.";
  if (name.length < NAME_MIN) return `Name must be at least ${NAME_MIN} characters.`;
  if (name.length > NAME_MAX) return `Name must be at most ${NAME_MAX} characters.`;
  if (!/^[A-Za-z. ]+$/.test(name)) return 'Use letters, spaces and dots only.';
  return '';
}

/** Phone: required, exactly 10 digits, Indian mobile (starts with 6–9). */
export function validatePhone(value) {
  const phone = String(value ?? '').trim();
  if (!phone) return 'Please enter a mobile number.';
  if (!/^\d{10}$/.test(phone)) return 'Enter exactly 10 digits.';
  if (!/^[6-9]/.test(phone)) return 'Indian mobile numbers start with 6, 7, 8 or 9.';
  return '';
}

/** Token amount: required, whole number, at least ₹10,000, not more than the flat price. */
export function validateTokenAmount(value, price) {
  const raw = String(value ?? '').trim();
  if (!raw) return 'Please enter the token amount.';
  const amount = Number(raw);
  if (!Number.isFinite(amount) || !Number.isInteger(amount)) return 'Enter a whole number of rupees.';
  if (amount < TOKEN_MIN) return 'Minimum token amount is ₹10,000.';
  if (Number.isFinite(price) && amount > price) return 'Token cannot be more than the flat price.';
  return '';
}

/** Validates the whole form. Returns { field: message } for invalid fields only. */
export function validateBooking(values, price) {
  const errors = {
    buyer_name: validateBuyerName(values.buyer_name),
    phone: validatePhone(values.phone),
    token_amount: validateTokenAmount(values.token_amount, price),
  };
  Object.keys(errors).forEach((key) => {
    if (!errors[key]) delete errors[key];
  });
  return errors;
}
