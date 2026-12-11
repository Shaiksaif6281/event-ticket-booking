import { screen, within } from "@testing-library/react";
import userEvent from "@testing-library/user-event";
import { api } from "../api/endpoints";
import { makeBooking, makeEvent } from "../test/fixtures";
import { ADMIN, renderWithApp } from "../test/renderWithApp";
import { EventsPage } from "./EventsPage";

const events = [
  makeEvent({ id: 1, name: "Rock Night", seatsAvailable: 120 }),
  makeEvent({ id: 2, code: "HAMLET", name: "Hamlet", category: "theatre", seatsAvailable: 0 }),
];

describe("EventsPage", () => {
  afterEach(() => vi.restoreAllMocks());

  it("shows upcoming events", async () => {
    vi.spyOn(api, "searchEvents").mockResolvedValue(events);
    renderWithApp(<EventsPage />);

    expect(await screen.findByRole("heading", { name: "Rock Night" })).toBeInTheDocument();
    expect(screen.getByRole("heading", { name: "Hamlet" })).toBeInTheDocument();
    expect(screen.getByRole("button", { name: "Sold out" })).toBeDisabled();
  });

  it("searches with the chosen filters", async () => {
    const search = vi.spyOn(api, "searchEvents").mockResolvedValue(events);
    renderWithApp(<EventsPage />);
    await screen.findByRole("heading", { name: "Rock Night" });

    await userEvent.type(screen.getByLabelText("Event name"), "ham");
    await userEvent.click(screen.getByRole("button", { name: "Search" }));

    expect(search).toHaveBeenLastCalledWith("jwt", expect.objectContaining({ name: "ham" }));
  });

  it("says so when nothing matches", async () => {
    vi.spyOn(api, "searchEvents").mockResolvedValue([]);
    renderWithApp(<EventsPage />);

    expect(await screen.findByText("No events match these filters.")).toBeInTheDocument();
  });

  it("books tickets and confirms with the updated seat count", async () => {
    vi.spyOn(api, "searchEvents")
      .mockResolvedValueOnce(events)
      .mockResolvedValue([{ ...events[0], seatsAvailable: 118 }, events[1]]);
    const book = vi.spyOn(api, "bookTickets").mockResolvedValue(makeBooking({ tickets: 2 }));
    renderWithApp(<EventsPage />);
    await screen.findByRole("heading", { name: "Rock Night" });

    await userEvent.click(screen.getByRole("button", { name: "Add a ticket" }));
    await userEvent.click(screen.getByRole("button", { name: "Book 2 tickets" }));

    expect(book).toHaveBeenCalledWith("jwt", 1, 2);
    expect(await screen.findByRole("status")).toHaveTextContent("Booked 2 tickets for Rock Night");
    expect(await screen.findByText("118 seats left")).toBeInTheDocument();
  });

  it("hides admin controls from regular users", async () => {
    vi.spyOn(api, "searchEvents").mockResolvedValue(events);
    renderWithApp(<EventsPage />);
    await screen.findByRole("heading", { name: "Rock Night" });

    expect(screen.queryByRole("link", { name: "New event" })).not.toBeInTheDocument();
    expect(screen.queryByRole("button", { name: "Delete" })).not.toBeInTheDocument();
  });

  it("lets an admin add seats and delete events", async () => {
    vi.spyOn(api, "searchEvents").mockResolvedValue(events);
    const addSeats = vi.spyOn(api, "addSeats").mockResolvedValue({ ...events[1], seatsAvailable: 50 });
    const remove = vi.spyOn(api, "deleteEvent").mockResolvedValue(undefined);
    renderWithApp(<EventsPage />, { user: ADMIN });
    const hamlet = (await screen.findByRole("heading", { name: "Hamlet" })).closest("article")!;

    expect(screen.getByRole("link", { name: "New event" })).toBeInTheDocument();
    await userEvent.type(within(hamlet).getByLabelText("Seats to add"), "50");
    await userEvent.click(within(hamlet).getByRole("button", { name: "Add seats" }));
    expect(addSeats).toHaveBeenCalledWith("jwt", 2, 50);

    await userEvent.click(within(hamlet).getByRole("button", { name: "Delete" }));
    await userEvent.click(within(hamlet).getByRole("button", { name: "Yes, delete" }));
    expect(remove).toHaveBeenCalledWith("jwt", 2);
  });
});
