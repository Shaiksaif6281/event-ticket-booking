import { NavLink, Outlet, useNavigate } from "react-router-dom";
import { useAuth } from "../auth/AuthContext";

const navClass = ({ isActive }: { isActive: boolean }) =>
  `rounded-full px-3 py-1.5 text-sm font-semibold transition-colors ${
    isActive ? "bg-marigold text-ink" : "text-paper/80 hover:text-paper"
  }`;

/** App shell for signed-in pages: top bar with navigation and the signed-in user. */
export function Layout() {
  const { user, isAdmin, signOut } = useAuth();
  const navigate = useNavigate();

  return (
    <div className="min-h-screen">
      <header className="bg-ink">
        <div className="mx-auto flex max-w-6xl flex-wrap items-center justify-between gap-3 px-4 py-3 sm:px-6">
          <NavLink to="/" className="font-display text-2xl font-extrabold text-marigold">
            Stubly
          </NavLink>
          <nav className="flex flex-wrap items-center gap-1" aria-label="Main">
            <NavLink to="/" end className={navClass}>
              Events
            </NavLink>
            <NavLink to="/bookings" className={navClass}>
              My bookings
            </NavLink>
            {isAdmin && (
              <NavLink to="/admin/events/new" className={navClass}>
                Add event
              </NavLink>
            )}
          </nav>
          <div className="flex items-center gap-3 text-sm text-paper/80">
            <span className="hidden sm:inline">
              {user?.name}
              {isAdmin && (
                <span className="ml-2 rounded-full bg-paper/10 px-2 py-0.5 text-xs text-marigold">Admin</span>
              )}
            </span>
            <button
              type="button"
              className="rounded-full border border-paper/25 px-3 py-1.5 font-semibold text-paper hover:border-paper/60"
              onClick={() => {
                signOut();
                navigate("/login");
              }}
            >
              Log out
            </button>
          </div>
        </div>
      </header>
      <main className="pb-16">
        <Outlet />
      </main>
    </div>
  );
}
