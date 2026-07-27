import { Response } from "express";

export type ApiErrorCode =
  | "VALIDATION_ERROR"
  | "UNKNOWN_STAGE"
  | "STAGE_FULL"
  | "INTERNAL_ERROR";

export type ApiErrorBody = {
  error: {
    code: ApiErrorCode;
    message: string;
    details?: Record<string, unknown>;
  };
};

export function sendApiError(
  res: Response,
  status: number,
  code: ApiErrorCode,
  message: string,
  details?: Record<string, unknown>
): Response {
  const body: ApiErrorBody = { error: { code, message } };
  if (details !== undefined) {
    body.error.details = details;
  }
  return res.status(status).json(body);
}
