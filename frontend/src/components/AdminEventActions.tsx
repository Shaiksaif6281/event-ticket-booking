import { FormEvent, useState } from "react";
import { Link } from "react-router-dom";
import { api } from "../api/endpoints";
import type { EventItem } from "../api/types";
import { useAuth } from "../auth/AuthContext";
import { ErrorNote, errorMessage } from "./ErrorNote";

/** Admin controls on an event ticket: add seats, edit, delete (with confirmation). */
export function AdminEventActions({ event, onChanged }: { event: EventItem; onChanged: () => void }) {
  const { token } = useAuth();
  const [seats, setSeats] = useState("");
  const [confirmDelete, setConfirmDelete] = useState(false);
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState<string | null>(null);

  async function run(action: () => Promise<unknown>) {
    setBusy(true);
    setError(null);
    try {
      await action();
      onChanged();
    } catch (e) {
      setError(errorMessage(e));
    } finally {
      setBusy(false);
    }
  }

  function addSeats(e: FormEvent) {
    e.preventDefault();
    void run(async () => {
      await api.addSeats(token!, event.id, Number(seats));
      setSeats("");
    });
  }

  return (
    <div className="space-y-2">
      <div className="flex flex-wrap items-center gap-2">
        <form onSubmit={addSeats} className="flex items-center gap-2">
          <input
            aria-label="Seats to add"
            type="number"
            min={1}
            step={1}
            required
            placeholder="50"
            value={seats}
            onChange={(e) => setSeats(e.target.value)}
            className="input h-9 w-20 py-1"
          />
          <button type="submit" className="btn-ghost h-9" disabled={busy}>
            Add seats
          </button>
        </form>
        <Link to={`/admin/events/${event.id}/edit`} className="btn-ghost h-9">
          Edit
        </Link>
        {confirmDelete ? (
          <>
            <button
              type="button"
              className="btn-danger h-9"
              disabled={busy}
              onClick={() => void run(() => api.deleteEvent(token!, event.id))}
            >
              Yes, delete
            </button>
            <button type="button" className="btn-ghost h-9" onClick={() => setConfirmDelete(false)}>
              Keep
            </button>
          </>
        ) : (
          <button type="button" className="btn-ghost h-9 text-rose" onClick={() => setConfirmDelete(true)}>
            Delete
          </button>
        )}
      </div>
      {confirmDelete && <p className="text-xs text-ink-mute">Deleting also removes every booking for this event.</p>}
      <ErrorNote message={error} />
    </div>
  );
}
