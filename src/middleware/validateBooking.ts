import { NextFunction, Request, Response } from "express";
import { capacityFor } from "../db";
import { writeError } from "./errors";
import { SanitizedBookingBody } from "./sanitize";

const SLOT_PATTERN = /^\d{4}-\d{2}-\d{2}T\d{2}$/;

export type ValidatedBookingBody = {
  production: string;
  stage: string;
  slot: string;
  crewSize: number;
};

function asBookingBody(body: Request["body"]): SanitizedBookingBody {
  return body || {};
}

export function validateCreateBooking(
  req: Request,
  res: Response,
  next: NextFunction
): void {
  const body = asBookingBody(req.body);

  if (!body.production) {
    writeError(res, 400, "production required", "production_required");
    return;
  }

  if (!body.stage) {
    writeError(res, 400, "stage required", "stage_required");
    return;
  }

  if (!body.slot) {
    writeError(res, 400, "slot required", "slot_required");
    return;
  }

  if (!SLOT_PATTERN.test(body.slot)) {
    writeError(res, 400, "slot must match YYYY-MM-DDTHH", "invalid_slot");
    return;
  }

  if (capacityFor(body.stage) === undefined) {
    writeError(res, 400, "unknown stage", "unknown_stage");
    return;
  }

  const crewSize = body.crewSize ?? 1;
  if (!Number.isInteger(crewSize) || crewSize < 1) {
    writeError(res, 400, "crewSize must be a positive integer", "invalid_crew_size");
    return;
  }

  req.body = {
    production: body.production,
    stage: body.stage,
    slot: body.slot,
    crewSize,
  } satisfies ValidatedBookingBody;

  next();
}
