import { ConflictError, ValidationError } from "../errors/AppError";
import { EventRepository } from "../repositories/eventRepository";
import { Event } from "../types/domain";
import { EventInput } from "../validation/eventSchemas";

/** Business rules for managing events (unique codes, no events scheduled in the past). */
export class EventService {
  constructor(
    private readonly events: EventRepository,
    private readonly now: () => Date,
  ) {}

  listUpcoming(): Event[] {
    return this.events.listUpcoming(this.now());
  }

  create(input: EventInput): Event {
    this.assertInFuture(input.dateTime);
    this.assertCodeAvailable(input.code);
    return this.events.create(input);
  }

  private assertInFuture(dateTime: string) {
    if (new Date(dateTime) <= this.now()) {
      throw new ValidationError("dateTime: Event must be scheduled in the future");
    }
  }

  private assertCodeAvailable(code: string, exceptEventId?: number) {
    const existing = this.events.findByCode(code);
    if (existing && existing.id !== exceptEventId) {
      throw new ConflictError("DUPLICATE_EVENT_CODE", `An event with code "${code}" already exists`);
    }
  }
}
