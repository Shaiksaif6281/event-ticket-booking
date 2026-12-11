import { DB } from "../db/database";
import { BookingRecord, BookingStatus, EventCategory } from "../types/domain";
import { fromCents } from "./eventRepository";

interface BookingRow {
  id: number;
  user_id: number;
  tickets: number;
  unit_price_cents: number;
  total_cents: number;
  status: BookingStatus;
  booked_at: string;
  cancelled_at: string | null;
  event_id: number;
  event_code: string;
  event_name: string;
  event_venue: string;
  event_category: EventCategory;
  event_date_time: string;
}

const SELECT_WITH_EVENT = `
  SELECT b.*, e.code AS event_code, e.name AS event_name, e.venue AS event_venue,
         e.category AS event_category, e.date_time AS event_date_time
  FROM bookings b JOIN events e ON e.id = b.event_id`;

const toBooking = (row: BookingRow): BookingRecord => ({
  id: row.id,
  userId: row.user_id,
  tickets: row.tickets,
  ticketPrice: fromCents(row.unit_price_cents),
  totalPrice: fromCents(row.total_cents),
  status: row.status,
  bookedAt: row.booked_at,
  cancelledAt: row.cancelled_at,
  event: {
    id: row.event_id,
    code: row.event_code,
    name: row.event_name,
    venue: row.event_venue,
    category: row.event_category,
    dateTime: row.event_date_time,
  },
});

export interface NewBooking {
  userId: number;
  eventId: number;
  tickets: number;
  unitPriceCents: number;
  bookedAt: string;
}

/**
 * Data access for bookings. Seat changes and booking rows are always written in
 * one transaction so the two can never drift apart.
 */
export class BookingRepository {
  constructor(private readonly db: DB) {}

  findById(id: number): BookingRecord | undefined {
    const row = this.db.prepare(`${SELECT_WITH_EVENT} WHERE b.id = ?`).get(id) as BookingRow | undefined;
    return row && toBooking(row);
  }

  listForUser(userId: number): BookingRecord[] {
    const rows = this.db
      .prepare(`${SELECT_WITH_EVENT} WHERE b.user_id = ? ORDER BY b.booked_at DESC, b.id DESC`)
      .all(userId) as BookingRow[];
    return rows.map(toBooking);
  }

  /**
   * Reserves seats and records the booking atomically. The seat decrement is
   * conditional (`seats_available >= tickets`), so even concurrent requests can
   * never push availability below zero. Returns undefined when seats ran out.
   */
  
createIfSeatsAvailable(booking: NewBooking): BookingRecord | undefined {
  return this.db.transaction(() => {
    // Check whether this user already has a confirmed booking for this event.
    const existing = this.db
      .prepare(
        `SELECT id, tickets
         FROM bookings
         WHERE user_id = @userId
           AND event_id = @eventId
           AND status = 'confirmed'`,
      )
      .get(booking) as { id: number; tickets: number } | undefined;

    // Reserve the requested seats.
    const reserved = this.db
      .prepare(
        "UPDATE events SET seats_available = seats_available - @tickets WHERE id = @eventId AND seats_available >= @tickets",
      )
      .run(booking);

    if (reserved.changes === 0) return undefined;

    if (existing) {
      // Add tickets to the existing booking.
      this.db
        .prepare(
          `UPDATE bookings
           SET tickets = tickets + @tickets,
               total_cents = total_cents + @totalCents
           WHERE id = @id`,
        )
        .run({
          id: existing.id,
          tickets: booking.tickets,
          totalCents: booking.unitPriceCents * booking.tickets,
        });

      return this.findById(existing.id);
    }

    // Create a new booking if one does not already exist.
    const result = this.db
      .prepare(
        `INSERT INTO bookings (user_id, event_id, tickets, unit_price_cents, total_cents, status, booked_at)
         VALUES (@userId, @eventId, @tickets, @unitPriceCents, @totalCents, 'confirmed', @bookedAt)`,
      )
      .run({
        ...booking,
        totalCents: booking.unitPriceCents * booking.tickets,
      });

    return this.findById(Number(result.lastInsertRowid));
  })();
}
}
