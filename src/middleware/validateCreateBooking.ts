import { Request, Response, NextFunction } from "express";
import { capacityFor } from "../db";
import { sendApiError } from "../lib/apiError";

const SLOT_PATTERN = /^\d{4}-\d{2}-\d{2}T\d{2}$/;
const MAX_PRODUCTION_LENGTH = 128;

export type ValidatedBookingBody = {
  production: string;
  stage: string;
  slot: string;
  crewSize: number;
};

type FieldError = {
  field: string;
  message: string;
};

function parseCrewSize(value: unknown): number | null {
  if (value === undefined || value === null || value === "") {
    return 1;
  }
  if (typeof value === "number" && Number.isInteger(value)) {
    return value;
  }
  if (typeof value === "string" && /^\d+$/.test(value)) {
    return parseInt(value, 10);
  }
  return null;
}

export function validateCreateBooking(req: Request, res: Response, next: NextFunction): void {
  const body = req.body || {};
  const fieldErrors: FieldError[] = [];

  const production = body.production;
  if (production === undefined || production === null || production === "") {
    fieldErrors.push({ field: "production", message: "production required" });
  } else if (typeof production !== "string") {
    fieldErrors.push({ field: "production", message: "production must be a string" });
  } else if (production.length > MAX_PRODUCTION_LENGTH) {
    fieldErrors.push({
      field: "production",
      message: "production must be at most " + MAX_PRODUCTION_LENGTH + " characters",
    });
  }

  const stage = body.stage;
  if (stage === undefined || stage === null || stage === "") {
    fieldErrors.push({ field: "stage", message: "stage required" });
  } else if (typeof stage !== "string") {
    fieldErrors.push({ field: "stage", message: "stage must be a string" });
  } else if (capacityFor(stage) === undefined) {
    sendApiError(res, 400, "UNKNOWN_STAGE", "unknown stage", { stage });
    return;
  }

  const slot = body.slot;
  if (slot === undefined || slot === null || slot === "") {
    fieldErrors.push({ field: "slot", message: "slot required" });
  } else if (typeof slot !== "string") {
    fieldErrors.push({ field: "slot", message: "slot must be a string" });
  } else if (!SLOT_PATTERN.test(slot)) {
    fieldErrors.push({
      field: "slot",
      message: 'slot must match format YYYY-MM-DDTHH (e.g. "2026-07-04T09")',
    });
  }

  const parsedCrewSize = parseCrewSize(body.crewSize);
  if (parsedCrewSize === null) {
    fieldErrors.push({ field: "crewSize", message: "crewSize must be a positive integer" });
  } else if (parsedCrewSize < 1) {
    fieldErrors.push({ field: "crewSize", message: "crewSize must be at least 1" });
  } else if (typeof stage === "string" && stage !== "") {
    const cap = capacityFor(stage);
    if (cap !== undefined && parsedCrewSize > cap) {
      fieldErrors.push({
        field: "crewSize",
        message: "crewSize cannot exceed stage capacity of " + cap,
      });
    }
  }

  if (fieldErrors.length > 0) {
    sendApiError(res, 400, "VALIDATION_ERROR", "validation failed", { fields: fieldErrors });
    return;
  }

  req.body = {
    production: production as string,
    stage: stage as string,
    slot: slot as string,
    crewSize: parsedCrewSize as number,
  } satisfies ValidatedBookingBody;

  next();
}
