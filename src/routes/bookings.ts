import { Router } from "express";
import { all, findById } from "../db";
import { sendApiError } from "../lib/apiError";
import { sanitizeBody } from "../middleware/sanitizeBody";
import { validateCreateBooking } from "../middleware/validateCreateBooking";
import { createBooking } from "../services/bookingService";

export const bookingsRouter = Router();

bookingsRouter.post("/", sanitizeBody, validateCreateBooking, (req, res) => {
  const result = createBooking(req.body);

  if ("code" in result) {
    return sendApiError(res, 409, result.code, result.message, result.details);
  }

  return res.status(201).json(result);
});

bookingsRouter.get("/", (_req, res) => {
  res.json(all());
});

bookingsRouter.get("/:id", (req, res) => {
  const b = findById(req.params.id);
  if (!b) return res.status(404).send("not found");
  res.json(b);
});
