from fastapi import APIRouter

router = APIRouter(prefix="/api/bookings", tags=["bookings"])

# B2 builds:
#   POST /api/bookings  -> create booking (no double booking, 409 if taken)
#   GET  /api/bookings  -> list all bookings (newest first)
