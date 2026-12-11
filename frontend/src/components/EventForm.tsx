import { FormEvent, useState } from "react";
import { CATEGORIES, type Category, type EventInput, type EventItem } from "../api/types";
import { ErrorNote, errorMessage } from "./ErrorNote";
import { Field, SelectField } from "./Field";

/** ISO string -> value for <input type="datetime-local"> in the viewer's time zone. */
function toLocalInput(iso: string): string {
  const d = new Date(iso);
  const pad = (n: number) => String(n).padStart(2, "0");
  return `${d.getFullYear()}-${pad(d.getMonth() + 1)}-${pad(d.getDate())}T${pad(d.getHours())}:${pad(d.getMinutes())}`;
}

interface Props {
  initial?: EventItem;
  submitLabel: string;
  onSubmit: (input: EventInput) => Promise<void>;
}

/** Admin form for adding or editing an event. Server-side rules (unique code etc.) surface as an alert. */
export function EventForm({ initial, submitLabel, onSubmit }: Props) {
  const [form, setForm] = useState({
    code: initial?.code ?? "",
    name: initial?.name ?? "",
    venue: initial?.venue ?? "",
    category: (initial?.category ?? "concert") as Category,
    dateTime: initial ? toLocalInput(initial.dateTime) : "",
    ticketPrice: initial ? String(initial.ticketPrice) : "",
    seatsAvailable: initial ? String(initial.seatsAvailable) : "",
  });
  const [error, setError] = useState<string | null>(null);
  const [busy, setBusy] = useState(false);
  const set = (key: keyof typeof form) => (e: React.ChangeEvent<HTMLInputElement | HTMLSelectElement>) =>
    setForm((f) => ({ ...f, [key]: e.target.value }));

  async function submit(e: FormEvent) {
    e.preventDefault();
    setBusy(true);
    setError(null);
    try {
      await onSubmit({
        code: form.code.trim(),
        name: form.name.trim(),
        venue: form.venue.trim(),
        category: form.category,
        dateTime: new Date(form.dateTime).toISOString(),
        ticketPrice: Number(form.ticketPrice),
        seatsAvailable: Number(form.seatsAvailable),
      });
    } catch (err) {
      setError(errorMessage(err));
    } finally {
      setBusy(false);
    }
  }

  return (
    <form onSubmit={submit} className="grid gap-4 sm:grid-cols-2">
      <Field
        label="Event code"
        required
        placeholder="IPL-MI-CSK"
        hint="Unique. Letters, numbers, - and _."
        value={form.code}
        onChange={set("code")}
      />
      <SelectField label="Category" value={form.category} onChange={set("category")}>
        {CATEGORIES.map((c) => (
          <option key={c} value={c}>
            {c[0].toUpperCase() + c.slice(1)}
          </option>
        ))}
      </SelectField>
      <Field label="Name" required className="sm:col-span-2" value={form.name} onChange={set("name")} />
      <Field label="Venue" required className="sm:col-span-2" value={form.venue} onChange={set("venue")} />
      <Field label="Date and time" type="datetime-local" required value={form.dateTime} onChange={set("dateTime")} />
      <Field
        label="Ticket price (₹)"
        type="number"
        min={0}
        step="0.01"
        required
        value={form.ticketPrice}
        onChange={set("ticketPrice")}
      />
      <Field
        label="Seats available"
        type="number"
        min={0}
        step={1}
        required
        value={form.seatsAvailable}
        onChange={set("seatsAvailable")}
      />
      <div className="sm:col-span-2">
        <ErrorNote message={error} />
      </div>
      <div className="sm:col-span-2">
        <button type="submit" className="btn-primary" disabled={busy}>
          {busy ? "Saving…" : submitLabel}
        </button>
      </div>
    </form>
  );
}
