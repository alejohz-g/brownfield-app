# Port of src/legacy/rates.js — surge before volume discount is the contract.

import math
from datetime import date


def base_rate(stage: str) -> int:
    if stage == "stage-a":
        return 159
    if stage == "stage-b":
        return 134
    if stage == "backlot":
        return 139
    if stage == "vfx-stage":
        return 129
    return 119


def is_peak(slot: str) -> bool:
    date_part = slot.split("T")[0]
    parts = date_part.split("-")
    year = int(parts[0])
    month = int(parts[1])
    day = int(parts[2])
    d = date(year, month, day)
    dow = d.weekday()  # Mon=0 … Sun=6; mirrors JS getDay() for weekend check
    weekend = dow == 5 or dow == 6
    peak_month = month == 7 or month == 12
    return weekend or peak_month


def rate_for(stage: str, slot: str, crew_size) -> float:
    base = base_rate(stage)
    rate = base * crew_size
    if is_peak(slot):
        rate = rate * 1.25
    if crew_size >= 5:
        rate = rate * 0.92
    if crew_size > 8:
        rate = rate * 0.85
    # Match JS Math.round (half-up), not Python round (banker's rounding).
    return math.floor(rate * 100 + 0.5) / 100
