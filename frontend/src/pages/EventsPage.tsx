import { useCallback, useEffect, useState } from "react";
import { Link } from "react-router-dom";
import { api } from "../api/endpoints";
import type { EventFilters, EventItem } from "../api/types";
import { useAuth } from "../auth/AuthContext";
import { AdminEventActions } from "../components/AdminEventActions";
import { ErrorNote, errorMessage } from "../components/ErrorNote";
import { EventTicket } from "../components/EventTicket";
import { SearchFilters } from "../components/SearchFilters";
import { pluralize } from "../lib/format";

/** Dashboard: search upcoming events and book tickets. Admins also manage events here. */
export function EventsPage() {
  const { token, user, isAdmin } = useAuth();
  const [filters, setFilters] = useState<EventFilters>({});
  const [events, setEvents] = useState<EventItem[] | null>(null);
  const [error, setError] = useState<string | null>(null);
  const [notice, setNotice] = useState<string | null>(null);

  const load = useCallback(
    async (current: EventFilters) => {
      try {
        setError(null);
        setEvents(await api.searchEvents(token!, current));
      } catch (e) {
        setError(errorMessage(e, "Couldn't load events."));
        setEvents([]);
      }
    },
    [token],
  );

  useEffect(() => {
    void load(filters);
  }, [filters, load]);

  async function book(eventId: number, tickets: number) {
    const booking = await api.bookTickets(token!, eventId, tickets);
    setNotice(`Booked ${pluralize(booking.tickets, "ticket")} for ${booking.event.name}`);
    await load(filters);
  }

  const firstName = user?.name.split(" ")[0];

  return (
    <>
      <section className="mb-8 bg-ink pb-10 pt-8">
        <div className="page">
          <div className="flex flex-wrap items-end justify-between gap-4">
            <div>
              <p className="text-paper/70">Hi {firstName},</p>
              <h1 className="font-display text-4xl font-extrabold text-paper sm:text-5xl">What's on</h1>
            </div>
            {isAdmin && (
              <Link to="/admin/events/new" className="btn-primary">
                New event
              </Link>
            )}
          </div>
          <div className="mt-6">
            <SearchFilters onSearch={(f) => setFilters({ ...f })} />
          </div>
        </div>
      </section>

      <div className="page">
        {notice && (
          <div
            role="status"
            className="mb-6 flex items-center justify-between gap-3 rounded-xl bg-teal-pale px-4 py-3 text-sm text-teal"
          >
            <span>
              {notice}.{" "}
              <Link to="/bookings" className="font-semibold underline">
                See my bookings
              </Link>
            </span>
            <button type="button" aria-label="Dismiss" className="font-bold" onClick={() => setNotice(null)}>
              ×
            </button>
          </div>
        )}
        <ErrorNote message={error} />

        {events === null ? (
          <p className="py-16 text-center text-ink-mute">Loading events…</p>
        ) : events.length === 0 ? (
          <div className="py-16 text-center">
            <p className="font-display text-2xl font-bold text-ink">No events match these filters.</p>
            <p className="mt-2 text-ink-soft">Try a wider date range or clear the filters.</p>
          </div>
        ) : (
          <>
            <p className="mb-4 text-sm text-ink-mute">{pluralize(events.length, "event")}, soonest first</p>
            <div className="grid gap-5 lg:grid-cols-2">
              {events.map((event) => (
                <EventTicket
                  key={event.id}
                  event={event}
                  onBook={book}
                  adminActions={
                    isAdmin ? <AdminEventActions event={event} onChanged={() => void load(filters)} /> : undefined
                  }
                />
              ))}
            </div>
          </>
        )}
      </div>
    </>
  );
}
