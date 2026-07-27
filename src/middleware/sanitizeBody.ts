import { Request, Response, NextFunction } from "express";

const ALLOWED_KEYS = ["production", "stage", "slot", "crewSize"] as const;

export type SanitizedBookingBody = {
  production?: string;
  stage?: string;
  slot?: string;
  crewSize?: number | string;
};

function trimString(value: unknown): string | undefined {
  if (typeof value !== "string") {
    return undefined;
  }
  return value.trim();
}

export function sanitizeBody(req: Request, _res: Response, next: NextFunction): void {
  const raw = req.body && typeof req.body === "object" ? req.body : {};
  const sanitized: SanitizedBookingBody = {};

  for (const key of ALLOWED_KEYS) {
    if (Object.prototype.hasOwnProperty.call(raw, key)) {
      sanitized[key] = raw[key];
    }
  }

  if (sanitized.production !== undefined) {
    sanitized.production = trimString(sanitized.production);
  }
  if (sanitized.stage !== undefined) {
    sanitized.stage = trimString(sanitized.stage);
  }
  if (sanitized.slot !== undefined) {
    sanitized.slot = trimString(sanitized.slot);
  }

  req.body = sanitized;
  next();
}
