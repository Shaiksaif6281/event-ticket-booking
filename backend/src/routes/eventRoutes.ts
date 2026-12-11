import { Router } from "express";
import { requireAdmin } from "../middleware/auth";
import { EventService } from "../services/eventService";
import { addSeatsSchema, createEventSchema, searchEventsSchema, updateEventSchema } from "../validation/eventSchemas";
import { parseId } from "../validation/params";
import { validate } from "../validation/validate";

/** Routes under /api/events. Authentication is applied by the caller. */
export function eventRoutes(events: EventService): Router {
  const router = Router();

  router.get("/", (_req, res) => {
    res.json(events.listUpcoming());
  });

  // Must be registered before "/:id" so "search" is not treated as an id.
  router.get("/search", (req, res) => {
    res.json(events.search(validate(searchEventsSchema, req.query)));
  });

  router.get("/:id", (req, res) => {
    res.json(events.getById(parseId(req.params.id)));
  });

  router.post("/", requireAdmin, (req, res) => {
    res.status(201).json(events.create(validate(createEventSchema, req.body)));
  });

  router.put("/:id", requireAdmin, (req, res) => {
    res.json(events.update(parseId(req.params.id), validate(updateEventSchema, req.body)));
  });

  router.delete("/:id", requireAdmin, (req, res) => {
    events.delete(parseId(req.params.id));
    res.status(204).end();
  });

  router.post("/:id/add-seats", requireAdmin, (req, res) => {
    const { seats } = validate(addSeatsSchema, req.body);
    res.json(events.addSeats(parseId(req.params.id), seats));
  });

  return router;
}
