// THE ONE file for all API calls (shared by F1 + F2).
// Components never call fetch directly – they only import these 4 functions.
//
// Mock vs real is decided ONLY by .env:
//   VITE_USE_MOCK=true  -> in-memory mock data (mockData.js)
//   VITE_USE_MOCK=false -> real backend at VITE_API_URL
// Both paths return data in the exact contract shape, and both throw an
// Error whose message is the backend's `error` text.

import { mockFlats, mockBookings } from './mockData.js';

const API_URL = import.meta.env.VITE_API_URL;
const USE_MOCK = import.meta.env.VITE_USE_MOCK === 'true';
const MOCK_DELAY_MS = 400;

/* ------------------------------------------------------------------ */
/* Real backend                                                        */
/* ------------------------------------------------------------------ */

async function request(path, options = {}) {
  let res;
  try {
    res = await fetch(`${API_URL}${path}`, {
      headers: { 'Content-Type': 'application/json' },
      ...options,
    });
  } catch {
    throw new Error('Could not reach the server. Please check your connection.');
  }

  let data = null;
  try {
    data = await res.json();
  } catch {
    data = null;
  }

  if (!res.ok) {
    throw new Error((data && data.error) || `Request failed (${res.status})`);
  }
  return data;
}

/* ------------------------------------------------------------------ */
/* Mock backend (behaves like the real one, incl. 404 / 409 / 400)     */
/* ------------------------------------------------------------------ */

// Working copies so mock bookings persist while the app is open.
const flatsDb = mockFlats.map((f) => ({ ...f }));
const bookingsDb = mockBookings.map((b) => ({ ...b }));

const wait = (ms) => new Promise((resolve) => setTimeout(resolve, ms));
const clone = (value) => JSON.parse(JSON.stringify(value));

async function mockGetFlats() {
  await wait(MOCK_DELAY_MS);
  return clone(flatsDb);
}

async function mockGetFlatById(id) {
  await wait(MOCK_DELAY_MS);
  const flat = flatsDb.find((f) => f.id === Number(id));
  if (!flat) throw new Error('Flat not found');
  return clone(flat);
}

async function mockCreateBooking(bookingData = {}) {
  await wait(MOCK_DELAY_MS);
  const { flat_id, buyer_name, phone, token_amount } = bookingData;

  if (!flat_id || !buyer_name || !phone || token_amount === undefined || token_amount === '') {
    throw new Error('flat_id, buyer_name, phone and token_amount are required');
  }

  const flat = flatsDb.find((f) => f.id === Number(flat_id));
  if (!flat) throw new Error('Flat not found');
  if (flat.status === 'booked') throw new Error('Flat already booked');

  flat.status = 'booked';
  const booking_id = bookingsDb.reduce((max, b) => Math.max(max, b.booking_id), 0) + 1;
  bookingsDb.push({
    booking_id,
    flat_no: flat.flat_no,
    buyer_name,
    phone: String(phone),
    token_amount: Number(token_amount),
    booked_at: new Date().toISOString(),
  });

  return { booking_id, flat_no: flat.flat_no, status: 'booked' };
}

async function mockGetBookings() {
  await wait(MOCK_DELAY_MS);
  return clone(bookingsDb);
}

/* ------------------------------------------------------------------ */
/* Public API – names are fixed by the contract                        */
/* ------------------------------------------------------------------ */

/** GET /api/flats -> Promise<Flat[]> */
export function getFlats() {
  return USE_MOCK ? mockGetFlats() : request('/api/flats');
}

/** GET /api/flats/:id -> Promise<Flat> */
export function getFlatById(id) {
  return USE_MOCK ? mockGetFlatById(id) : request(`/api/flats/${id}`);
}

/** POST /api/bookings -> Promise<{ booking_id, flat_no, status }> */
export function createBooking(bookingData) {
  return USE_MOCK
    ? mockCreateBooking(bookingData)
    : request('/api/bookings', { method: 'POST', body: JSON.stringify(bookingData) });
}

/** GET /api/bookings -> Promise<Booking[]> */
export function getBookings() {
  return USE_MOCK ? mockGetBookings() : request('/api/bookings');
}
