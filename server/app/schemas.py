from typing import Literal
from pydantic import BaseModel

class Flat(BaseModel):
    id: int
    flat_no: str
    floor: int
    type: Literal["2BHK", "3BHK"]
    area_sqft: int
    price: int
    status: Literal["available", "booked"]

# ---- B2 adds booking models below this line ----
import re
import unicodedata

from pydantic import StrictInt, StrictStr, field_validator


# Strict types: "100000" (text) is not accepted where the contract says number.
class BookingCreate(BaseModel):
    flat_id: StrictInt
    buyer_name: StrictStr
    phone: StrictStr
    token_amount: StrictInt

    @field_validator("flat_id")
    @classmethod
    def check_flat_id(cls, value: int) -> int:
        if value < 1:
            raise ValueError("flat_id: must be a positive whole number")
        return value

    @field_validator("buyer_name")
    @classmethod
    def check_buyer_name(cls, value: str) -> str:
        name = value.strip()
        # Unicode category L = letter, M = vowel sign (needed for names like "રિયા").
        kinds = [unicodedata.category(char)[0] for char in name]
        only_allowed = all(
            char in " ." or kind in "LM" for char, kind in zip(name, kinds)
        )
        if not (2 <= len(name) <= 60 and only_allowed and "L" in kinds):
            raise ValueError("buyer_name: must be 2–60 letters")
        return name

    @field_validator("phone")
    @classmethod
    def check_phone(cls, value: str) -> str:
        if not re.fullmatch(r"[6-9][0-9]{9}", value):
            raise ValueError("phone: must be a 10-digit Indian mobile number")
        return value

    @field_validator("token_amount")
    @classmethod
    def check_token_amount(cls, value: int) -> int:
        if value < 10000:
            raise ValueError("token_amount: minimum is ₹10,000")
        return value


class BookingCreated(BaseModel):
    booking_id: int
    flat_no: str
    status: Literal["booked"]


class Booking(BaseModel):
    booking_id: int
    flat_no: str
    buyer_name: str
    phone: str
    token_amount: int
    booked_at: str  # UTC, e.g. 2026-12-30T11:20:00Z
