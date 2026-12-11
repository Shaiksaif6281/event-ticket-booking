import { FormEvent, useState } from "react";
import { CATEGORIES, type EventFilters } from "../api/types";
import { Field, SelectField } from "./Field";

const EMPTY: Required<EventFilters> = {
  name: "",
  venue: "",
  category: "",
  from: "",
  to: "",
  minPrice: "",
  maxPrice: "",
};

/** Search by name, venue, category, date range and price range. */
export function SearchFilters({ onSearch }: { onSearch: (filters: Required<EventFilters>) => void }) {
  const [filters, setFilters] = useState(EMPTY);
  const [open, setOpen] = useState(false);
  const set = (key: keyof EventFilters) => (e: React.ChangeEvent<HTMLInputElement | HTMLSelectElement>) =>
    setFilters((f) => ({ ...f, [key]: e.target.value }));

  function submit(e: FormEvent) {
    e.preventDefault();
    onSearch(filters);
  }

  function clear() {
    setFilters(EMPTY);
    onSearch(EMPTY);
  }

  return (
    <form
      onSubmit={submit}
      className="rounded-2xl bg-white p-4 shadow-[0_1px_0_rgba(20,33,61,0.08)] sm:p-5"
      role="search"
    >
      <div className="grid gap-3 sm:grid-cols-[2fr_1.4fr_1fr_auto] sm:items-end">
        <Field label="Event name" placeholder="Try “IPL” or “Hamlet”" value={filters.name} onChange={set("name")} />
        <Field label="Venue" placeholder="City or venue" value={filters.venue} onChange={set("venue")} />
        <SelectField label="Category" value={filters.category} onChange={set("category")}>
          <option value="">Any</option>
          {CATEGORIES.map((c) => (
            <option key={c} value={c} className="capitalize">
              {c[0].toUpperCase() + c.slice(1)}
            </option>
          ))}
        </SelectField>
        <button type="submit" className="btn-primary h-[42px]">
          Search
        </button>
      </div>

      <div className={`${open ? "grid" : "hidden"} mt-3 gap-3 sm:grid-cols-4`}>
        <Field label="From" type="date" value={filters.from} onChange={set("from")} />
        <Field label="To" type="date" value={filters.to} onChange={set("to")} />
        <Field
          label="Min price (₹)"
          type="number"
          min={0}
          inputMode="decimal"
          value={filters.minPrice}
          onChange={set("minPrice")}
        />
        <Field
          label="Max price (₹)"
          type="number"
          min={0}
          inputMode="decimal"
          value={filters.maxPrice}
          onChange={set("maxPrice")}
        />
      </div>
      <div className="mt-3 flex items-center justify-between gap-3">
        <button
          type="button"
          className="text-sm font-semibold text-ink-soft underline-offset-2 hover:text-ink hover:underline"
          aria-expanded={open}
          onClick={() => setOpen((o) => !o)}
        >
          {open ? "Hide dates and prices" : "Filter by dates and prices"}
        </button>
        <button
          type="button"
          className="text-sm font-semibold text-ink-mute underline-offset-2 hover:underline"
          onClick={clear}
        >
          Clear filters
        </button>
      </div>
    </form>
  );
}
