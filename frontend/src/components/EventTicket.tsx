import { ReactNode, useState } from "react";
import type { EventItem } from "../api/types";
import { hasStarted, isSoldOut, seatsLabel } from "../lib/eventStatus";
import { dateParts, formatPrice, pluralize } from "../lib/format";
import { CategoryTag } from "./CategoryTag";

interface Props {
  event: EventItem;
  now?: Date;
  /** Books `tickets` for the event. Rejects with an Error whose message is shown to the user. */
  onBook: (eventId: number, tickets: number) => Promise<void>;
  /** Extra controls (edit, delete, add seats) shown to admins below the ticket. */
  adminActions?: ReactNode;
}

/**
 * An event drawn as an admission ticket: the body holds the details and the
 * Book control, the perforated stub on the left holds the date.
 */
export function EventTicket({ event, now = new Date(), onBook, adminActions }: Props) {
  const [tickets, setTickets] = useState(1);
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState<string | null>(null);

  const soldOut = isSoldOut(event);
  const started = hasStarted(event, now);
  const bookable = !soldOut && !started;
  const max = Math.max(1, event.seatsAvailable);
  const when = dateParts(event.dateTime);

  const change = (delta: number) => setTickets((n) => Math.min(max, Math.max(1, n + delta)));

  async function book() {
    setBusy(true);
    setError(null);
    try {
      await onBook(event.id, tickets);
      setTickets(1);
    } catch (e) {
      setError(e instanceof Error ? e.message : "Booking failed. Try again.");
    } finally {
      setBusy(false);
    }
  }

  const unavailableLabel = soldOut ? "Sold out" : "Already started";

  return (
    <article className={`ticket flex ${bookable ? "" : "ticket--muted"}`}>
      <div className="ticket-stub flex shrink-0 flex-col items-center justify-center px-2 py-5 text-center sm:w-28">
        <span className="text-xs font-semibold text-ink-mute">{when.weekday}</span>
        <span className="font-display text-5xl font-extrabold leading-none text-ink">{when.day}</span>
        <span className="font-display text-base font-bold text-ink">{when.month}</span>
        <span className="mt-2 text-xs text-ink-soft">{when.time}</span>
      </div>

      <div className="flex min-w-0 flex-1 flex-col gap-3 p-5">
        <div className="flex flex-wrap items-center gap-2">
          <CategoryTag category={event.category} />
          <span className="text-xs text-ink-mute">{event.code}</span>
        </div>
        <div>
          <h3 className="font-display text-xl font-bold leading-tight text-ink">{event.name}</h3>
          <p className="mt-1 text-sm text-ink-soft">{event.venue}</p>
        </div>

        <div className="mt-auto flex flex-wrap items-end justify-between gap-3">
          <div>
            <p className="font-display text-2xl font-bold text-ink">{formatPrice(event.ticketPrice)}</p>
            <p className={`text-sm ${event.seatsAvailable <= 10 ? "font-semibold text-rose" : "text-ink-mute"}`}>
              {seatsLabel(event.seatsAvailable)}
            </p>
          </div>

          {bookable ? (
            <div className="flex items-center gap-2">
              <div className="flex items-center rounded-full border border-ink/15 bg-white">
                <button
                  type="button"
                  className="stepper-btn"
                  aria-label="Remove a ticket"
                  onClick={() => change(-1)}
                  disabled={tickets <= 1 || busy}
                >
                  −
                </button>
                <input
                  aria-label="Tickets"
                  type="number"
                  min={1}
                  max={max}
                  value={tickets}
                  onChange={(e) => {
                    const n = Math.floor(Number(e.target.value));
                    setTickets(Number.isFinite(n) ? Math.min(max, Math.max(1, n)) : 1);
                  }}
                  className="w-10 bg-transparent text-center font-semibold text-ink [appearance:textfield] focus:outline-none [&::-webkit-inner-spin-button]:appearance-none"
                />
                <button
                  type="button"
                  className="stepper-btn"
                  aria-label="Add a ticket"
                  onClick={() => change(1)}
                  disabled={tickets >= max || busy}
                >
                  +
                </button>
              </div>
              <button type="button" className="btn-primary" onClick={book} disabled={busy}>
                {busy ? "Booking…" : `Book ${pluralize(tickets, "ticket")}`}
              </button>
            </div>
          ) : (
            <button type="button" className="btn-primary" disabled>
              {unavailableLabel}
            </button>
          )}
        </div>

        {error && (
          <p role="alert" className="rounded-lg bg-rose-pale px-3 py-2 text-sm text-rose">
            {error}
          </p>
        )}
        {adminActions && <div className="border-t border-dashed border-ink/15 pt-3">{adminActions}</div>}
      </div>
    </article>
  );
}
