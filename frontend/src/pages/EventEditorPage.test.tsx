import { render, screen } from "@testing-library/react";
import userEvent from "@testing-library/user-event";
import { MemoryRouter, Route, Routes } from "react-router-dom";
import { api } from "../api/endpoints";
import { AuthProvider } from "../auth/AuthContext";
import { makeEvent } from "../test/fixtures";
import { ADMIN } from "../test/renderWithApp";
import { EventEditorPage } from "./EventEditorPage";

function renderAt(path: string) {
  localStorage.setItem("stubly.session", JSON.stringify({ token: "jwt", user: ADMIN }));
  render(
    <AuthProvider>
      <MemoryRouter initialEntries={[path]}>
        <Routes>
          <Route path="/admin/events/new" element={<EventEditorPage />} />
          <Route path="/admin/events/:id/edit" element={<EventEditorPage />} />
          <Route path="/" element={<p>Events home</p>} />
        </Routes>
      </MemoryRouter>
    </AuthProvider>,
  );
}

describe("EventEditorPage", () => {
  afterEach(() => vi.restoreAllMocks());

  it("loads an event, saves changes and returns to the events page", async () => {
    vi.spyOn(api, "getEvent").mockResolvedValue(makeEvent({ id: 5 }));
    const update = vi.spyOn(api, "updateEvent").mockResolvedValue(makeEvent({ id: 5, name: "Rock Night II" }));
    renderAt("/admin/events/5/edit");

    const name = await screen.findByLabelText("Name");
    await userEvent.clear(name);
    await userEvent.type(name, "Rock Night II");
    await userEvent.click(screen.getByRole("button", { name: "Save changes" }));

    expect(update).toHaveBeenCalledWith("jwt", 5, expect.objectContaining({ name: "Rock Night II" }));
    expect(await screen.findByText("Events home")).toBeInTheDocument();
  });

  it("shows an error when the event cannot be loaded", async () => {
    vi.spyOn(api, "getEvent").mockRejectedValue(new Error("Event not found"));
    renderAt("/admin/events/99/edit");

    expect(await screen.findByRole("alert")).toHaveTextContent("Event not found");
  });

  it("offers an empty form for a new event", () => {
    renderAt("/admin/events/new");

    expect(screen.getByRole("heading", { name: "Add an event" })).toBeInTheDocument();
    expect(screen.getByLabelText("Event code")).toHaveValue("");
  });
});
