import { Booking, countForSlot, capacityFor, insert, nextId } from "../db";
import { ValidatedBookingBody } from "../middleware/validateBooking";

// Legacy JS module pulled in without types.
const rates = require("../legacy/rates");

export type CreateBookingFailure = {
  ok: false;
  status: number;
  error: string;
  code: string;
};

export type CreateBookingSuccess = {
  ok: true;
  booking: Booking;
};

export type CreateBookingResult = CreateBookingSuccess | CreateBookingFailure;

export function createBooking(input: ValidatedBookingBody): CreateBookingResult {
  const cap = capacityFor(input.stage);
  if (cap === undefined) {
    return {
      ok: false,
      status: 400,
      error: "unknown stage",
      code: "unknown_stage",
    };
  }

  const taken = countForSlot(input.stage, input.slot);
  if (taken + input.crewSize > cap) {
    return {
      ok: false,
      status: 409,
      error: "stage full",
      code: "stage_full",
    };
  }

  const rate = rates.rateFor(input.stage, input.slot, input.crewSize);

  const booking: Booking = {
    id: nextId(),
    production: input.production,
    stage: input.stage,
    slot: input.slot,
    crewSize: input.crewSize,
    ratePaid: rate,
    createdAt: new Date().toISOString(),
  };

  insert(booking);
  return { ok: true, booking };
}
