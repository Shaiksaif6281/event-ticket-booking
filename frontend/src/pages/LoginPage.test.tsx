import { render, screen } from "@testing-library/react";
import userEvent from "@testing-library/user-event";
import { MemoryRouter, Route, Routes } from "react-router-dom";
import { api } from "../api/endpoints";
import { ApiError } from "../api/client";
import { AuthProvider } from "../auth/AuthContext";
import { LoginPage } from "./LoginPage";

function renderLogin() {
  render(
    <AuthProvider>
      <MemoryRouter initialEntries={["/login"]}>
        <Routes>
          <Route path="/login" element={<LoginPage />} />
          <Route path="/" element={<p>Events home</p>} />
        </Routes>
      </MemoryRouter>
    </AuthProvider>,
  );
}

describe("LoginPage", () => {
  afterEach(() => vi.restoreAllMocks());

  it("logs in, remembers the session and goes to the events page", async () => {
    const session = { token: "jwt", user: { id: 1, name: "Asha", email: "asha@example.com", role: "user" as const } };
    const login = vi.spyOn(api, "login").mockResolvedValue(session);
    renderLogin();

    await userEvent.type(screen.getByLabelText("Email"), "asha@example.com");
    await userEvent.type(screen.getByLabelText("Password"), "secret123");
    await userEvent.click(screen.getByRole("button", { name: "Log in" }));

    expect(login).toHaveBeenCalledWith({ email: "asha@example.com", password: "secret123" });
    expect(await screen.findByText("Events home")).toBeInTheDocument();
    expect(JSON.parse(localStorage.getItem("stubly.session")!)).toEqual(session);
  });

  it("shows why login failed", async () => {
    vi.spyOn(api, "login").mockRejectedValue(new ApiError(401, "UNAUTHORIZED", "Invalid email or password"));
    renderLogin();

    await userEvent.type(screen.getByLabelText("Email"), "asha@example.com");
    await userEvent.type(screen.getByLabelText("Password"), "nope");
    await userEvent.click(screen.getByRole("button", { name: "Log in" }));

    expect(await screen.findByRole("alert")).toHaveTextContent("Invalid email or password");
  });
});
