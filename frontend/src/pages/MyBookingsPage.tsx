import { useEffect, useState } from "react";
import { Link } from "react-router-dom";
import { api } from "../api/endpoints";
import type { Booking } from "../api/types";
import { useAuth } from "../auth/AuthContext";
import { BookingRow } from "../components/BookingRow";
import { ErrorNote, errorMessage } from "../components/ErrorNote";

/** The signed-in user's bookings, newest first, with Cancel where allowed. */
export function MyBookingsPage() {
  const { token } = useAuth();
  const [bookings, setBookings] = useState<Booking[] | null>(null);
  const [error, setError] = useState<string | null>(null);

  useEffect(() => {
    api
      .myBookings(token!)
      .then(setBookings)
      .catch((e) => {
        setError(errorMessage(e, "Couldn't load your bookings."));
        setBookings([]);
      });
  }, [token]);

  async function cancel(bookingId: number) {
    const updated = await api.cancelBooking(token!, bookingId);
    setBookings((list) => list?.map((b) => (b.id === updated.id ? updated : b)) ?? null);
  }

  return (
    <div className="page max-w-3xl pt-10">
      <h1 className="font-display text-4xl font-extrabold text-ink">My bookings</h1>
      <p className="mt-2 text-ink-soft">You can cancel a booking any time before the event starts.</p>
      <div className="mt-8">
        <ErrorNote message={error} />
        {bookings === null ? (
          <p className="py-12 text-center text-ink-mute">Loading your bookings…</p>
        ) : bookings.length === 0 && !error ? (
          <div className="rounded-2xl border border-dashed border-ink/20 px-6 py-14 text-center">
            <p className="font-display text-2xl font-bold text-ink">You haven't booked anything yet.</p>
            <Link to="/" className="btn-primary mt-6 inline-flex">
              Browse events
            </Link>
          </div>
        ) : (
          <ul className="space-y-4">
            {bookings.map((booking) => (
              <BookingRow key={booking.id} booking={booking} onCancel={cancel} />
            ))}
          </ul>
        )}
      </div>
    </div>
  );
}
