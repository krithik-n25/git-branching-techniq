// Mock data in the EXACT contract shape (see f1.md section 4).
// Field names are snake_case and must never be renamed.

// Tower A: 5 floors x 4 flats. Positions 1 and 4 are corner 3BHKs,
// positions 2 and 3 are middle 2BHKs. Higher floors are slightly pricier.
const BOOKED_FLAT_NOS = ['A-101', 'A-203', 'A-302', 'A-404'];

function makeFlat(floor, position) {
  const id = (floor - 1) * 4 + position;
  const isCorner = position === 1 || position === 4;
  const type = isCorner ? '3BHK' : '2BHK';

  const area_sqft = isCorner
    ? (position === 1 ? 1580 : 1650)
    : (position === 2 ? 1120 : 1180);

  const price = isCorner
    ? 6200000 + (floor - 1) * 250000 + (position === 4 ? 150000 : 0)
    : 4200000 + (floor - 1) * 150000 + (position === 3 ? 100000 : 0);

  const flat_no = `A-${floor}0${position}`;

  return {
    id,
    flat_no,
    floor,
    type,
    area_sqft,
    price,
    status: BOOKED_FLAT_NOS.includes(flat_no) ? 'booked' : 'available',
  };
}

export const mockFlats = [];
for (let floor = 1; floor <= 5; floor += 1) {
  for (let position = 1; position <= 4; position += 1) {
    mockFlats.push(makeFlat(floor, position));
  }
}

export const mockBookings = [
  {
    booking_id: 1,
    flat_no: 'A-101',
    buyer_name: 'Riya Shah',
    phone: '9876543210',
    token_amount: 100000,
    booked_at: '2026-12-20T11:20:00Z',
  },
  {
    booking_id: 2,
    flat_no: 'A-203',
    buyer_name: 'Harsh Patel',
    phone: '9824012345',
    token_amount: 150000,
    booked_at: '2026-12-22T06:45:00Z',
  },
  {
    booking_id: 3,
    flat_no: 'A-302',
    buyer_name: 'Dhruvi Mehta',
    phone: '9909876543',
    token_amount: 100000,
    booked_at: '2026-12-26T09:10:00Z',
  },
  {
    booking_id: 4,
    flat_no: 'A-404',
    buyer_name: 'Kunal Desai',
    phone: '9725551234',
    token_amount: 200000,
    booked_at: '2026-12-28T13:30:00Z',
  },
];
