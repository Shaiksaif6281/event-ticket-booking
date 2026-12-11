import { render, screen } from "@testing-library/react";
import userEvent from "@testing-library/user-event";
import { NOW, makeEvent } from "../test/fixtures";
import { EventTicket } from "./EventTicket";

describe("EventTicket", () => {
  it("shows the event's details", () => {
    render(<EventTicket event={makeEvent()} now={NOW} onBook={vi.fn()} />);

    expect(screen.getByRole("heading", { name: "Rock Night" })).toBeInTheDocument();
    expect(screen.getByText("Palace Grounds, Bengaluru")).toBeInTheDocument();
    expect(screen.getByText("₹1,499.50")).toBeInTheDocument();
    expect(screen.getByText("120 seats left")).toBeInTheDocument();
    expect(screen.getByText("ROCK-2030")).toBeInTheDocument();
  });

  it("books the chosen number of tickets", async () => {
    const onBook = vi.fn().mockResolvedValue(undefined);
    render(<EventTicket event={makeEvent()} now={NOW} onBook={onBook} />);

    await userEvent.click(screen.getByRole("button", { name: "Add a ticket" }));
    await userEvent.click(screen.getByRole("button", { name: "Add a ticket" }));
    await userEvent.click(screen.getByRole("button", { name: /book 3 tickets/i }));

    expect(onBook).toHaveBeenCalledWith(1, 3);
  });

  it("does not let the ticket count go below 1 or above the seats available", async () => {
    render(<EventTicket event={makeEvent({ seatsAvailable: 2 })} now={NOW} onBook={vi.fn()} />);
    const count = screen.getByLabelText("Tickets");

    expect(screen.getByRole("button", { name: "Remove a ticket" })).toBeDisabled();
    await userEvent.click(screen.getByRole("button", { name: "Add a ticket" }));
    expect(count).toHaveValue(2);
    expect(screen.getByRole("button", { name: "Add a ticket" })).toBeDisabled();
  });

  it("disables booking when the event is sold out", () => {
    render(<EventTicket event={makeEvent({ seatsAvailable: 0 })} now={NOW} onBook={vi.fn()} />);

    expect(screen.getByRole("button", { name: "Sold out" })).toBeDisabled();
  });

  it("disables booking when the event has already started", () => {
    render(<EventTicket event={makeEvent({ dateTime: "2030-01-01T09:00:00.000Z" })} now={NOW} onBook={vi.fn()} />);

    expect(screen.getByRole("button", { name: "Already started" })).toBeDisabled();
  });

  it("shows the server's error when booking fails", async () => {
    const onBook = vi.fn().mockRejectedValue(new Error("Only 1 seat is available"));
    render(<EventTicket event={makeEvent()} now={NOW} onBook={onBook} />);

    await userEvent.click(screen.getByRole("button", { name: /book 1 ticket/i }));

    expect(await screen.findByRole("alert")).toHaveTextContent("Only 1 seat is available");
  });
});
