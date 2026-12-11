import { Router } from "express";
import { BookingService } from "../services/bookingService";
import { bookTicketsSchema } from "../validation/bookingSchemas";
import { parseId } from "../validation/params";
import { validate } from "../validation/validate";

/** POST /api/events/:id/book — mounted on the events router path. */
export function eventBookingRoutes(bookings: BookingService): Router {
  const router = Router();
  router.post("/:id/book", (req, res) => {
    const { tickets } = validate(bookTicketsSchema, req.body);
    res.status(201).json(bookings.book(req.user!.id, parseId(req.params.id), tickets));
  });
  return router;
}

/** Routes under /api/bookings. */
export function bookingRoutes(bookings: BookingService): Router {
  const router = Router();

  router.get("/me", (req, res) => {
    res.json(bookings.listForUser(req.user!.id));
  });

  router.post("/:id/cancel", (req, res) => {
    res.json(bookings.cancel(req.user!.id, parseId(req.params.id)));
  });

  return router;
}
