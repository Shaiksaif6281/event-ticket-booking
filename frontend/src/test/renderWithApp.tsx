import { render } from "@testing-library/react";
import { ReactElement } from "react";
import { MemoryRouter, Route, Routes } from "react-router-dom";
import type { User } from "../api/types";
import { AuthProvider } from "../auth/AuthContext";

export const USER: User = { id: 2, name: "Asha", email: "asha@example.com", role: "user" };
export const ADMIN: User = { id: 1, name: "Admin", email: "admin@example.com", role: "admin" };

/** Renders `ui` at `path` with a signed-in user (or none) and a stub for every other route. */
export function renderWithApp(
  ui: ReactElement,
  { user = USER as User | null, path = "/", extraRoutes = {} as Record<string, string> } = {},
) {
  if (user) localStorage.setItem("stubly.session", JSON.stringify({ token: "jwt", user }));
  return render(
    <AuthProvider>
      <MemoryRouter initialEntries={[path]}>
        <Routes>
          <Route path={path} element={ui} />
          {Object.entries(extraRoutes).map(([p, text]) => (
            <Route key={p} path={p} element={<p>{text}</p>} />
          ))}
        </Routes>
      </MemoryRouter>
    </AuthProvider>,
  );
}
