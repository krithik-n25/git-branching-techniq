import { useRef, useState } from 'react';
import { createBooking } from '../api/api.js';
import { formatPrice } from '../utils/format.js';
import { formatPercent } from '../utils/f2helpers.js';
import {
  validateBooking,
  validateBuyerName,
  validatePhone,
  validateTokenAmount,
} from '../utils/validate.js';
import './BookingForm.css';

const EMPTY = { buyer_name: '', phone: '', token_amount: '' };
const FIELD_ORDER = ['buyer_name', 'phone', 'token_amount'];

/**
 * Buyer form. typing -> validate on blur -> validate all on submit
 * -> createBooking(contract body) -> onSuccess / onError.
 * The parent shows the API error banner, so a 409 can switch the page
 * to the "booked" view without losing the message.
 */
export default function BookingForm({ flat, onSuccess, onError }) {
  const [values, setValues] = useState(EMPTY);
  const [errors, setErrors] = useState({});
  const [submitting, setSubmitting] = useState(false);
  const busy = useRef(false); // blocks double-click double submits
  const inputs = useRef({});

  const validators = {
    buyer_name: (v) => validateBuyerName(v),
    phone: (v) => validatePhone(v),
    token_amount: (v) => validateTokenAmount(v, flat.price),
  };

  const setField = (name, value) => {
    setValues((prev) => ({ ...prev, [name]: value }));
    // once a field has shown an error, re-check it live so the error clears as they fix it
    if (errors[name]) {
      setErrors((prev) => ({ ...prev, [name]: validators[name](value) }));
    }
  };

  const onBlur = (e) => {
    const { name, value } = e.target;
    setErrors((prev) => ({ ...prev, [name]: validators[name](value) }));
  };

  const onSubmit = async (e) => {
    e.preventDefault();
    if (busy.current) return;

    const found = validateBooking(values, flat.price);
    setErrors(found);
    const firstBad = FIELD_ORDER.find((f) => found[f]);
    if (firstBad) {
      inputs.current[firstBad]?.focus();
      return; // nothing is sent
    }

    // exact contract body: numbers stay numbers, phone stays a string
    const body = {
      flat_id: Number(flat.id),
      buyer_name: values.buyer_name.trim(),
      phone: values.phone.trim(),
      token_amount: Number(values.token_amount),
    };

    busy.current = true;
    setSubmitting(true);
    onError(null);
    try {
      const result = await createBooking(body);
      onSuccess({ ...result, buyer_name: body.buyer_name, token_amount: body.token_amount });
    } catch (err) {
      onError(err.message); // backend's own text, e.g. "Flat already booked"
    } finally {
      busy.current = false;
      setSubmitting(false);
    }
  };

  const token = Number(values.token_amount);
  const showPreview = values.token_amount !== '' && Number.isFinite(token) && token > 0;

  const field = (name, label, help, inputProps, prefix) => {
    const error = errors[name];
    const helpId = `${name}-help`;
    const errId = `${name}-error`;
    return (
      <div className={`b-field${error ? ' has-error' : ''}`}>
        <label className="b-field__label" htmlFor={name}>{label}</label>
        <div className="b-field__control">
          {prefix && <span className="b-field__prefix" aria-hidden="true">{prefix}</span>}
          <input
            ref={(el) => { inputs.current[name] = el; }}
            id={name}
            name={name}
            className="b-field__input"
            value={values[name]}
            onChange={(e) => setField(name, e.target.value)}
            onBlur={onBlur}
            aria-invalid={error ? 'true' : 'false'}
            aria-describedby={`${helpId}${error ? ` ${errId}` : ''}`}
            disabled={submitting}
            {...inputProps}
          />
        </div>
        <p className="b-field__help" id={helpId}>{help}</p>
        {error && (
          <p className="b-field__error" id={errId} role="alert">
            {error}
          </p>
        )}
      </div>
    );
  };

  return (
    <form className="booking-form" onSubmit={onSubmit} noValidate aria-labelledby="booking-form-title">
      <div className="booking-form__head">
        <p className="eyebrow booking-form__eyebrow">Book this flat</p>
        <h2 className="booking-form__title" id="booking-form-title">Buyer details</h2>
      </div>

      {field('buyer_name', 'Buyer name', 'Full name as on ID. Letters, spaces and dots.', {
        type: 'text',
        autoComplete: 'name',
        maxLength: 60,
        placeholder: 'Riya Shah',
      })}

      {field('phone', 'Phone', '10-digit Indian mobile number.', {
        type: 'tel',
        inputMode: 'numeric',
        autoComplete: 'tel-national',
        maxLength: 10,
        placeholder: '9876543210',
      })}

      {field(
        'token_amount',
        'Token amount',
        `Minimum ₹10,000 · up to ${formatPrice(flat.price)}.`,
        { type: 'number', inputMode: 'numeric', min: 10000, step: 1, placeholder: '100000' },
        '₹',
      )}

      <p className={`booking-form__preview${showPreview ? ' is-visible' : ''}`} aria-live="polite">
        {showPreview
          ? `Token: ${formatPrice(token)} (${formatPercent(token, flat.price)} of price)`
          : 'Token preview will appear here'}
      </p>

      <button type="submit" className="btn btn--primary booking-form__submit" disabled={submitting}>
        {submitting ? (
          <>
            <span className="booking-form__spinner" aria-hidden="true" /> Booking…
          </>
        ) : (
          <>
            Book {flat.flat_no} <span className="btn__arrow" aria-hidden="true">→</span>
          </>
        )}
      </button>
    </form>
  );
}
