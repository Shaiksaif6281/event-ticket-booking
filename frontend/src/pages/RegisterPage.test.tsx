import { screen } from "@testing-library/react";
import userEvent from "@testing-library/user-event";
import { api } from "../api/endpoints";
import { ApiError } from "../api/client";
import { renderWithApp } from "../test/renderWithApp";
import { RegisterPage } from "./RegisterPage";

describe("RegisterPage", () => {
  afterEach(() => vi.restoreAllMocks());

  async function fillAndSubmit() {
    await userEvent.type(screen.getByLabelText("Full name"), "Asha Rao");
    await userEvent.type(screen.getByLabelText("Email"), "asha@example.com");
    await userEvent.type(screen.getByLabelText("Password"), "secret123");
    await userEvent.click(screen.getByRole("button", { name: "Create account" }));
  }

  it("creates the account and signs the user in", async () => {
    const register = vi.spyOn(api, "register").mockResolvedValue({
      token: "jwt",
      user: { id: 3, name: "Asha Rao", email: "asha@example.com", role: "user" },
    });
    renderWithApp(<RegisterPage />, { user: null, path: "/register", extraRoutes: { "/": "Events home" } });

    await fillAndSubmit();

    expect(register).toHaveBeenCalledWith({ name: "Asha Rao", email: "asha@example.com", password: "secret123" });
    expect(await screen.findByText("Events home")).toBeInTheDocument();
  });

  it("shows why registration failed", async () => {
    vi.spyOn(api, "register").mockRejectedValue(
      new ApiError(409, "EMAIL_TAKEN", "An account with this email already exists"),
    );
    renderWithApp(<RegisterPage />, { user: null, path: "/register" });

    await fillAndSubmit();

    expect(await screen.findByRole("alert")).toHaveTextContent("An account with this email already exists");
  });
});
