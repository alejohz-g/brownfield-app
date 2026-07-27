import { Router } from "express";
import { all, findById } from "../db";
import { writeError } from "../middleware/errors";
import { sanitizeBookingRequest } from "../middleware/sanitize";
import { validateCreateBooking, ValidatedBookingBody } from "../middleware/validateBooking";
import { createBooking } from "../services/bookingService";

export const bookingsRouter = Router();

bookingsRouter.post(
  "/",
  sanitizeBookingRequest,
  validateCreateBooking,
  (req, res) => {
    const body = req.body as ValidatedBookingBody;
    const result = createBooking(body);

    if (result.ok === true) {
      return res.status(201).json(result.booking);
    }

    const failure = result as Extract<typeof result, { ok: false }>;
    return writeError(res, failure.status, failure.error, failure.code);
  }
);

bookingsRouter.get("/", (_req, res) => {
  res.json(all());
});

bookingsRouter.get("/:id", (req, res) => {
  const b = findById(req.params.id);
  if (!b) return res.status(404).send("not found");
  res.json(b);
});
