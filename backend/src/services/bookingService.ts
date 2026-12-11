import { ConflictError, ForbiddenError, NotFoundError } from "../errors/AppError";
import { BookingRepository } from "../repositories/bookingRepository";
import { EventRepository, toCents } from "../repositories/eventRepository";
import { Booking, BookingRecord, Clock } from "../types/domain";

const toPublicBooking = ({ userId: _owner, ...booking }: BookingRecord): Booking => booking;

/** Business rules for booking and cancelling tickets. */
export class BookingService {
  constructor(
    private readonly bookings: BookingRepository,
    private readonly events: EventRepository,
    private readonly now: Clock,
  ) {}

  book(userId: number, eventId: number, tickets: number): Booking {
    const event = this.events.findById(eventId);
    if (!event) throw new NotFoundError("Event not found");
    const now = this.now();
    this.assertNotStarted(event.dateTime, now, "This event has already started and can no longer be booked");
    if (tickets > event.seatsAvailable) throw this.notEnoughSeats(event.seatsAvailable);

    const booking = this.bookings.createIfSeatsAvailable({
      userId,
      eventId,
      tickets,
      unitPriceCents: toCents(event.ticketPrice),
      bookedAt: now.toISOString(),
    });
    // Another request may have taken the seats between the read above and the write.
    if (!booking) throw this.notEnoughSeats(this.events.findById(eventId)?.seatsAvailable ?? 0);
    return toPublicBooking(booking);
  }

  listForUser(userId: number): Booking[] {
    return this.bookings.listForUser(userId).map(toPublicBooking);
  }

  cancel(userId: number, bookingId: number): Booking {
    const booking = this.bookings.findById(bookingId);
    if (!booking) throw new NotFoundError("Booking not found");
    if (booking.userId !== userId) throw new ForbiddenError("You can only cancel your own bookings");
    if (booking.status === "cancelled") throw this.alreadyCancelled();
    const now = this.now();
    this.assertNotStarted(
      booking.event.dateTime,
      now,
      "This event has already started, so the booking can no longer be cancelled",
    );

    const cancelled = this.bookings.cancelIfConfirmed(bookingId, now.toISOString());
    if (!cancelled) throw this.alreadyCancelled();
    return toPublicBooking(cancelled);
  }

  private assertNotStarted(eventDateTime: string, now: Date, message: string) {
    if (new Date(eventDateTime) <= now) throw new ConflictError("EVENT_STARTED", message);
  }

  private notEnoughSeats(available: number) {
    return new ConflictError(
      "NOT_ENOUGH_SEATS",
      available === 0 ? "This event is sold out (0 seats available)" : `Only ${available} seats are available`,
    );
  }

  private alreadyCancelled() {
    return new ConflictError("ALREADY_CANCELLED", "This booking has already been cancelled");
  }
}
