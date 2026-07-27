import { nextId, capacityFor, countForSlot, insert, Booking } from "../db";
import { ValidatedBookingBody } from "../middleware/validateCreateBooking";

// Legacy JS module pulled in without types.
const rates = require("../legacy/rates");

export type StageFullError = {
  code: "STAGE_FULL";
  message: string;
  details: { capacity: number; taken: number };
};

export function createBooking(input: ValidatedBookingBody): Booking | StageFullError {
  const { production, stage, slot, crewSize } = input;
  const cap = capacityFor(stage);
  const taken = countForSlot(stage, slot);

  if (taken + crewSize > cap) {
    return {
      code: "STAGE_FULL",
      message: "stage full",
      details: { capacity: cap, taken },
    };
  }

  const rate = rates.rateFor(stage, slot, crewSize);

  const booking: Booking = {
    id: nextId(),
    production,
    stage,
    slot,
    crewSize,
    ratePaid: rate,
    createdAt: new Date().toISOString(),
  };

  insert(booking);
  return booking;
}
