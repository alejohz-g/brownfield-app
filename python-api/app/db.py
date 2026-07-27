# In-memory store. Not shared with the TypeScript service.

from dataclasses import dataclass
from typing import Optional

CAPACITY: dict[str, int] = {
    "stage-a": 6,
    "stage-b": 4,
    "backlot": 5,
    "vfx-stage": 5,
}

_bookings: list["Booking"] = []
_counter = 1000


@dataclass
class Booking:
    id: str
    production: str
    stage: str
    slot: str
    crewSize: int
    ratePaid: float
    createdAt: str


def next_id() -> str:
    global _counter
    _counter += 1
    return f"BKG-{_counter}"


def capacity_for(stage: str) -> Optional[int]:
    return CAPACITY.get(stage)


def count_for_slot(stage: str, slot: str) -> int:
    return sum(b.crewSize for b in _bookings if b.stage == stage and b.slot == slot)


def insert(booking: Booking) -> None:
    _bookings.append(booking)


def all_bookings() -> list[Booking]:
    return list(_bookings)


def find_by_id(booking_id: str) -> Optional[Booking]:
    return next((b for b in _bookings if b.id == booking_id), None)
