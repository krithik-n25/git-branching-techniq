## 4. 🔒 THE CONTRACT (do not change anything here)

Shared by all 4 people. **Every field name, type and URL must match exactly.**
Field names are **snake_case**. Never rename them.

### 4.1 Data shapes

**Flat** (what the API returns)
```json
{
  "id": 1,
  "flat_no": "A-101",
  "floor": 1,
  "type": "2BHK",
  "area_sqft": 1150,
  "price": 4500000,
  "status": "available"
}
```
- `id` → integer (1–20)
- `flat_no` → string, format `A-<floor><0><position>` → `A-101 … A-104`, … `A-501 … A-504`
- `floor` → integer 1–5
- `type` → `"2BHK"` or `"3BHK"`
- `area_sqft` → integer
- `price` → integer, rupees (`4500000` = ₹45,00,000)
- `status` → `"available"` or `"booked"` (only these two)

**Booking** (returned by B2's `GET /api/bookings`)
```json
{
  "booking_id": 7,
  "flat_no": "A-101",
  "buyer_name": "Riya Shah",
  "phone": "9876543210",
  "token_amount": 100000,
  "booked_at": "2026-12-30T11:20:00Z"
}
```

### 4.2 API routes

| Method | URL | Owner | Request body | Success | Errors |
|---|---|---|---|---|---|
| GET | `/api/flats` | **B1** | – | `200` → list of Flat | – |
| GET | `/api/flats/{id}` | **B1** | – | `200` → one Flat | `404 {"error": "Flat not found"}` |
| POST | `/api/bookings` | B2 | `{"flat_id", "buyer_name", "phone", "token_amount"}` | `201 {"booking_id", "flat_no", "status": "booked"}` | `409 {"error": "Flat already booked"}`, `404 {"error": "Flat not found"}`, `400 {"error": "..."}` |
| GET | `/api/bookings` | B2 | – | `200` → list of Booking | – |

**Exact URLs:** `/api/flats`, no trailing slash. The frontend calls exactly these.

### 4.3 ⚠️ Error format (very important)
FastAPI's default error looks like `{"detail": "..."}`.
**Our contract uses `{"error": "..."}`.** So B1 must add global exception handlers
(section 7.3) so that **every** error, including 404s, validation errors and
unexpected crashes, comes back as:
```json
{ "error": "human readable message" }
```

