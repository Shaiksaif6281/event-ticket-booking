import { ReactNode } from "react";
import { Link } from "react-router-dom";

/** Split screen used by login and register: a big ticket on the left, the form on the right. */
export function AuthLayout({ title, intro, children }: { title: string; intro: string; children: ReactNode }) {
  return (
    <div className="grid min-h-screen lg:grid-cols-[1.1fr_1fr]">
      <aside className="relative hidden overflow-hidden bg-ink p-12 text-paper lg:flex lg:flex-col lg:justify-between">
        <Link to="/" className="font-display text-2xl font-extrabold text-marigold">
          Stubly
        </Link>
        <div className="ticket-hero max-w-md rotate-[-4deg]">
          <div className="ticket-hero__body">
            <p className="text-sm font-semibold text-ink-soft">Admit one</p>
            <p className="font-display text-4xl font-extrabold leading-tight text-ink">
              Concerts, matches, plays and talks near you.
            </p>
          </div>
          <div className="ticket-hero__stub">
            <span className="font-display text-3xl font-extrabold text-ink">01</span>
            <span className="text-xs text-ink-soft">seat</span>
          </div>
        </div>
        <p className="max-w-sm text-sm text-paper/70">
          Pick your seats in a few taps and keep every booking in one place.
        </p>
      </aside>
      <main className="flex items-center justify-center px-4 py-12 sm:px-8">
        <div className="w-full max-w-sm">
          <Link to="/" className="mb-10 block font-display text-2xl font-extrabold text-ink lg:hidden">
            Stubly
          </Link>
          <h1 className="font-display text-3xl font-extrabold text-ink">{title}</h1>
          <p className="mt-2 text-ink-soft">{intro}</p>
          <div className="mt-8">{children}</div>
        </div>
      </main>
    </div>
  );
}
