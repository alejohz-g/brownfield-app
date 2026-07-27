from datetime import datetime, timezone

from fastapi import APIRouter, Body
from fastapi.responses import JSONResponse, PlainTextResponse

from app import db, rates

router = APIRouter()


def _booking_dict(booking: db.Booking) -> dict:
    return {
        "id": booking.id,
        "production": booking.production,
        "stage": booking.stage,
        "slot": booking.slot,
        "crewSize": booking.crewSize,
        "ratePaid": booking.ratePaid,
        "createdAt": booking.createdAt,
    }


@router.post("")
def create_booking(body: dict = Body(default={})):
    body = body or {}

    production = body.get("production")
    if not isinstance(production, str) or not production.strip():
        return JSONResponse(
            status_code=400,
            content={"error": "production required", "code": "production_required"},
        )

    production = production.strip()
    if not body.get("stage"):
        # Legacy contract: 200 with a different error shape (no status-code fix here).
        return JSONResponse(status_code=200, content={"error": "stage missing"})

    crew_size = body.get("crewSize") if body.get("crewSize") else 1
    cap = db.capacity_for(body["stage"])
    if cap is None:
        return JSONResponse(status_code=400, content={"error": "unknown stage"})

    taken = db.count_for_slot(body["stage"], body.get("slot"))
    if taken + crew_size > cap:
        return JSONResponse(
            status_code=409,
            content={"error": "stage full", "capacity": cap, "taken": taken},
        )

    rate = rates.rate_for(body["stage"], body.get("slot"), crew_size)
    booking = db.Booking(
        id=db.next_id(),
        production=production,
        stage=body["stage"],
        slot=body.get("slot"),
        crewSize=crew_size,
        ratePaid=rate,
        createdAt=datetime.now(timezone.utc).isoformat().replace("+00:00", "Z"),
    )
    db.insert(booking)
    return JSONResponse(status_code=201, content=_booking_dict(booking))


@router.get("")
def list_bookings():
    return [_booking_dict(b) for b in db.all_bookings()]


@router.get("/{booking_id}")
def get_booking(booking_id: str):
    booking = db.find_by_id(booking_id)
    if not booking:
        return PlainTextResponse("not found", status_code=404)
    return _booking_dict(booking)
