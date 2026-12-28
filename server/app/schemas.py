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
