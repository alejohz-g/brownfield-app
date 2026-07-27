import { Response } from "express";

export type WriteErrorBody = {
  error: string;
  code: string;
};

export function writeError(
  res: Response,
  status: number,
  error: string,
  code: string
): Response {
  return res.status(status).json({ error, code });
}
