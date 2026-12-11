import { screen } from "@testing-library/react";
import { ADMIN, renderWithApp } from "../test/renderWithApp";
import { ProtectedRoute } from "./ProtectedRoute";

describe("ProtectedRoute", () => {
  it("sends signed-out visitors to the login page", () => {
    renderWithApp(
      <ProtectedRoute>
        <p>Secret</p>
      </ProtectedRoute>,
      { user: null, extraRoutes: { "/login": "Login page" } },
    );

    expect(screen.getByText("Login page")).toBeInTheDocument();
  });

  it("keeps regular users out of admin pages", () => {
    renderWithApp(
      <ProtectedRoute adminOnly>
        <p>Admin area</p>
      </ProtectedRoute>,
      { path: "/admin", extraRoutes: { "/": "Home" } },
    );

    expect(screen.getByText("Home")).toBeInTheDocument();
  });

  it("lets admins into admin pages", () => {
    renderWithApp(
      <ProtectedRoute adminOnly>
        <p>Admin area</p>
      </ProtectedRoute>,
      { user: ADMIN, path: "/admin" },
    );

    expect(screen.getByText("Admin area")).toBeInTheDocument();
  });
});
