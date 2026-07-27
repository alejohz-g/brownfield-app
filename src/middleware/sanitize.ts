import { NextFunction, Request, Response } from "express";
import { writeError } from "./errors";

const ALLOWED_FIELDS = ["production", "stage", "slot", "crewSize"] as const;
const MAX_STRING_LENGTH = 200;

export type SanitizedBookingBody = {
  production?: string;
  stage?: string;
  slot?: string;
  crewSize?: number;
};

function isPlainObject(value: unknown): value is Record<string, unknown> {
  return value !== null && typeof value === "object" && !Array.isArray(value);
}

function sanitizeString(value: unknown): string | undefined {
  if (typeof value !== "string") {
    return undefined;
  }
  const trimmed = value.trim();
  if (!trimmed || trimmed.length > MAX_STRING_LENGTH) {
    return undefined;
  }
  return trimmed;
}

function sanitizeCrewSize(value: unknown): number | undefined {
  if (value === undefined || value === null || value === "") {
    return undefined;
  }

  const parsed = typeof value === "number" ? value : Number(value);
  if (!Number.isInteger(parsed) || parsed < 1) {
    return undefined;
  }
  return parsed;
}

export function pickAllowedFields(body: unknown): Record<string, unknown> {
  if (!isPlainObject(body)) {
    return {};
  }

  const safe: Record<string, unknown> = {};
  for (const key of ALLOWED_FIELDS) {
    if (Object.prototype.hasOwnProperty.call(body, key)) {
      safe[key] = body[key];
    }
  }
  return safe;
}

export function sanitizeBookingBody(
  raw: Record<string, unknown>
): SanitizedBookingBody {
  const sanitized: SanitizedBookingBody = {};

  const production = sanitizeString(raw.production);
  if (production !== undefined) {
    sanitized.production = production;
  }

  const stage = sanitizeString(raw.stage);
  if (stage !== undefined) {
    sanitized.stage = stage;
  }

  const slot = sanitizeString(raw.slot);
  if (slot !== undefined) {
    sanitized.slot = slot;
  }

  const crewSize = sanitizeCrewSize(raw.crewSize);
  if (crewSize !== undefined) {
    sanitized.crewSize = crewSize;
  }

  return sanitized;
}

export function sanitizeBookingRequest(
  req: Request,
  res: Response,
  next: NextFunction
): void {
  if (req.method !== "POST") {
    next();
    return;
  }

  const allowed = pickAllowedFields(req.body);
  const sanitized = sanitizeBookingBody(allowed);

  if (
    req.body !== null &&
    typeof req.body === "object" &&
    !Array.isArray(req.body) &&
    Object.keys(req.body).length > 0 &&
    Object.keys(allowed).length === 0
  ) {
    writeError(res, 400, "invalid request body", "invalid_body");
    return;
  }

  req.body = sanitized;
  next();
}
