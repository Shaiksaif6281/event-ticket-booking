import { useEffect, useState } from "react";
import { Link, useNavigate, useParams } from "react-router-dom";
import { api } from "../api/endpoints";
import type { EventInput, EventItem } from "../api/types";
import { useAuth } from "../auth/AuthContext";
import { ErrorNote, errorMessage } from "../components/ErrorNote";
import { EventForm } from "../components/EventForm";

/** Admin page for adding a new event (/admin/events/new) or editing one (/admin/events/:id/edit). */
export function EventEditorPage() {
  const { id } = useParams();
  const editing = id !== undefined;
  const { token } = useAuth();
  const navigate = useNavigate();
  const [event, setEvent] = useState<EventItem | null>(null);
  const [error, setError] = useState<string | null>(null);

  useEffect(() => {
    if (!editing) return;
    api
      .getEvent(token!, Number(id))
      .then(setEvent)
      .catch((e) => setError(errorMessage(e, "Couldn't load this event.")));
  }, [editing, id, token]);

  async function save(input: EventInput) {
    if (editing) await api.updateEvent(token!, Number(id), input);
    else await api.createEvent(token!, input);
    navigate("/");
  }

  return (
    <div className="page max-w-2xl pt-10">
      <Link to="/" className="text-sm font-semibold text-ink-soft hover:text-ink">
        Back to events
      </Link>
      <h1 className="mt-3 font-display text-4xl font-extrabold text-ink">{editing ? "Edit event" : "Add an event"}</h1>
      <div className="mt-8 rounded-2xl bg-white p-6">
        <ErrorNote message={error} />
        {(!editing || event) && (
          <EventForm
            initial={event ?? undefined}
            submitLabel={editing ? "Save changes" : "Add event"}
            onSubmit={save}
          />
        )}
      </div>
    </div>
  );
}
