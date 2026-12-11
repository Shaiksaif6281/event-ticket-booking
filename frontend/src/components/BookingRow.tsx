import { useState } from "react";
import type { Booking } from "../api/types";
import { canCancel } from "../lib/eventStatus";
import { formatDateTime, formatPrice, pluralize } from "../lib/format";
import { CategoryTag } from "./CategoryTag";

interface Props {
  booking: Booking;
  now?: Date;
  onCancel: (bookingId: number) => Promise<void>;
}

/** One booking on the My Bookings page, with a two-step Cancel while it is still allowed. */
export function BookingRow({ booking, now = new Date(), onCancel }: Props) {
  const [confirming, setConfirming] = useState(false);
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const cancelled = booking.status === "cancelled";

  async function cancel() {
    setBusy(true);
    setError(null);
    try {
      await onCancel(booking.id);
      setConfirming(false);
    } catch (e) {
      setError(e instanceof Error ? e.message : "Cancelling failed. Try again.");
    } finally {
      setBusy(false);
    }
  }

  return (
    <li className={`rounded-2xl border bg-white p-5 ${cancelled ? "border-ink/10 opacity-70" : "border-ink/15"}`}>
      <div className="flex flex-wrap items-start justify-between gap-4">
        <div className="min-w-0">
          <div className="flex flex-wrap items-center gap-2">
            <CategoryTag category={booking.event.category} />
            <span
              className={`rounded-full px-2.5 py-0.5 text-xs font-semibold ${
                cancelled ? "bg-paper-deep text-ink-mute" : "bg-teal-pale text-teal"
              }`}
            >
              {cancelled ? "Cancelled" : "Confirmed"}
            </span>
          </div>
          <h3
            className={`mt-2 font-display text-lg font-bold text-ink ${cancelled ? "line-through decoration-1" : ""}`}
          >
            {booking.event.name}
          </h3>
          <p className="text-sm text-ink-soft">
            {formatDateTime(booking.event.dateTime)}, {booking.event.venue}
          </p>
          <p className="mt-1 text-xs text-ink-mute">
            Booked {formatDateTime(booking.bookedAt)}
            {booking.cancelledAt && `, cancelled ${formatDateTime(booking.cancelledAt)}`}
          </p>
        </div>
        <div className="text-right">
          <p className="text-sm text-ink-soft">{pluralize(booking.tickets, "ticket")}</p>
          <p className="font-display text-xl font-bold text-ink">{formatPrice(booking.totalPrice)}</p>
        </div>
      </div>

      {canCancel(booking, now) && (
        <div className="mt-4 flex flex-wrap items-center gap-2">
          {confirming ? (
            <>
              <span className="text-sm text-ink-soft">Cancel these tickets? The seats go back on sale.</span>
              <button type="button" className="btn-danger" onClick={cancel} disabled={busy}>
                {busy ? "Cancelling…" : "Yes, cancel"}
              </button>
              <button type="button" className="btn-ghost" onClick={() => setConfirming(false)} disabled={busy}>
                Keep booking
              </button>
            </>
          ) : (
            <button type="button" className="btn-ghost" onClick={() => setConfirming(true)}>
              Cancel booking
            </button>
          )}
        </div>
      )}
      {error && (
        <p role="alert" className="mt-3 rounded-lg bg-rose-pale px-3 py-2 text-sm text-rose">
          {error}
        </p>
      )}
    </li>
  );
}
