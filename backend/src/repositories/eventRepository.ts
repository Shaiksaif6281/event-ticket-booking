import { DB } from "../db/database";
import { Event, EventCategory } from "../types/domain";
import { EventInput } from "../validation/eventSchemas";

interface EventRow {
  id: number;
  code: string;
  name: string;
  venue: string;
  category: EventCategory;
  date_time: string;
  price_cents: number;
  seats_available: number;
}

export const toCents = (amount: number) => Math.round(amount * 100);
export const fromCents = (cents: number) => cents / 100;

const toEvent = (row: EventRow): Event => ({
  id: row.id,
  code: row.code,
  name: row.name,
  venue: row.venue,
  category: row.category,
  dateTime: row.date_time,
  ticketPrice: fromCents(row.price_cents),
  seatsAvailable: row.seats_available,
});

/** Data access for events. Money is stored as integer paise to avoid floating-point drift. */
export class EventRepository {
  constructor(private readonly db: DB) {}

  findById(id: number): Event | undefined {
    const row = this.db.prepare("SELECT * FROM events WHERE id = ?").get(id) as EventRow | undefined;
    return row && toEvent(row);
  }

  findByCode(code: string): Event | undefined {
    const row = this.db.prepare("SELECT * FROM events WHERE code = ?").get(code) as EventRow | undefined;
    return row && toEvent(row);
  }

  listUpcoming(now: Date): Event[] {
    const rows = this.db
      .prepare("SELECT * FROM events WHERE date_time > ? ORDER BY date_time ASC, id ASC")
      .all(now.toISOString()) as EventRow[];
    return rows.map(toEvent);
  }

  create(input: EventInput): Event {
    const result = this.db
      .prepare(
        `INSERT INTO events (code, name, venue, category, date_time, price_cents, seats_available)
         VALUES (@code, @name, @venue, @category, @dateTime, @priceCents, @seatsAvailable)`,
      )
      .run({ ...input, priceCents: toCents(input.ticketPrice) });
    return this.findById(Number(result.lastInsertRowid))!;
  }
}
