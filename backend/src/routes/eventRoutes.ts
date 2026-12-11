import { Router } from "express";
import { requireAdmin } from "../middleware/auth";
import { EventService } from "../services/eventService";
import { createEventSchema } from "../validation/eventSchemas";
import { validate } from "../validation/validate";

/** Routes under /api/events. Authentication is applied by the caller. */
export function eventRoutes(events: EventService): Router {
  const router = Router();

  router.get("/", (_req, res) => {
    res.json(events.listUpcoming());
  });

  router.post("/", requireAdmin, (req, res) => {
    const input = validate(createEventSchema, req.body);
    res.status(201).json(events.create(input));
  });

  return router;
}
