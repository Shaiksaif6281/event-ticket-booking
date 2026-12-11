import { DB } from "../db/database";
import { Event, EventCategory } from "../types/domain";
import { EventInput, EventSearch, EventUpdate } from "../validation/eventSchemas";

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

  /** Applies every provided filter. `from` must already be resolved (the service defaults it to "now"). */
  search(filters: EventSearch & { from: string }): Event[] {
    const where: string[] = ["date_time >= @from"];
    const params: Record<string, unknown> = { from: filters.from };
    if (filters.to) {
      where.push("date_time <= @to");
      params.to = filters.to;
    }
    if (filters.name) {
      where.push("instr(lower(name), lower(@name)) > 0");
      params.name = filters.name;
    }
    if (filters.venue) {
      where.push("instr(lower(venue), lower(@venue)) > 0");
      params.venue = filters.venue;
    }
    if (filters.category) {
      where.push("category = @category");
      params.category = filters.category;
    }
    if (filters.minPrice !== undefined) {
      where.push("price_cents >= @minCents");
      params.minCents = toCents(filters.minPrice);
    }
    if (filters.maxPrice !== undefined) {
      where.push("price_cents <= @maxCents");
      params.maxCents = toCents(filters.maxPrice);
    }
    const rows = this.db
      .prepare(`SELECT * FROM events WHERE ${where.join(" AND ")} ORDER BY date_time ASC, id ASC`)
      .all(params) as EventRow[];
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

  update(id: number, changes: EventUpdate): Event | undefined {
    const columns: Record<keyof EventUpdate, string> = {
      code: "code",
      name: "name",
      venue: "venue",
      category: "category",
      dateTime: "date_time",
      ticketPrice: "price_cents",
      seatsAvailable: "seats_available",
    };
    const params: Record<string, unknown> = { id };
    const sets = (Object.keys(changes) as (keyof EventUpdate)[]).map((key) => {
      params[key] = key === "ticketPrice" ? toCents(changes.ticketPrice!) : changes[key];
      return `${columns[key]} = @${key}`;
    });
    this.db.prepare(`UPDATE events SET ${sets.join(", ")} WHERE id = @id`).run(params);
    return this.findById(id);
  }

  delete(id: number): boolean {
    return this.db.prepare("DELETE FROM events WHERE id = ?").run(id).changes > 0;
  }

  addSeats(id: number, seats: number): Event | undefined {
    this.db.prepare("UPDATE events SET seats_available = seats_available + ? WHERE id = ?").run(seats, id);
    return this.findById(id);
  }
}
