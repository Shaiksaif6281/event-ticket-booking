import { ConflictError, NotFoundError, ValidationError } from "../errors/AppError";
import { EventRepository } from "../repositories/eventRepository";
import { Clock, Event } from "../types/domain";
import { EventInput, EventSearch, EventUpdate } from "../validation/eventSchemas";

/** Business rules for managing events (unique codes, no events scheduled in the past). */
export class EventService {
  constructor(
    private readonly events: EventRepository,
    private readonly now: Clock,
  ) {}

  listUpcoming(): Event[] {
    return this.events.listUpcoming(this.now());
  }

  /** Without a `from` date only upcoming events are searched. */
  search(filters: EventSearch): Event[] {
    return this.events.search({ ...filters, from: filters.from ?? this.now().toISOString() });
  }

  getById(id: number): Event {
    const event = this.events.findById(id);
    if (!event) throw new NotFoundError("Event not found");
    return event;
  }

  create(input: EventInput): Event {
    this.assertInFuture(input.dateTime);
    this.assertCodeAvailable(input.code);
    return this.events.create(input);
  }

  update(id: number, changes: EventUpdate): Event {
    this.getById(id);
    if (changes.dateTime) this.assertInFuture(changes.dateTime);
    if (changes.code) this.assertCodeAvailable(changes.code, id);
    return this.events.update(id, changes)!;
  }

  delete(id: number): void {
    if (!this.events.delete(id)) throw new NotFoundError("Event not found");
  }

  addSeats(id: number, seats: number): Event {
    this.getById(id);
    return this.events.addSeats(id, seats)!;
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
