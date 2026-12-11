import { render, screen } from "@testing-library/react";
import userEvent from "@testing-library/user-event";
import { makeEvent } from "../test/fixtures";
import { EventForm } from "./EventForm";

async function fill(label: string, value: string) {
  const input = screen.getByLabelText(label);
  await userEvent.clear(input);
  await userEvent.type(input, value);
}

describe("EventForm", () => {
  it("submits a new event with typed numbers and an ISO date", async () => {
    const onSubmit = vi.fn().mockResolvedValue(undefined);
    render(<EventForm submitLabel="Add event" onSubmit={onSubmit} />);

    await fill("Event code", "JAZZ-01");
    await fill("Name", "Jazz by the Bay");
    await fill("Venue", "NCPA, Mumbai");
    await userEvent.selectOptions(screen.getByLabelText("Category"), "concert");
    await fill("Date and time", "2030-03-01T19:00");
    await fill("Ticket price (₹)", "999.5");
    await fill("Seats available", "150");
    await userEvent.click(screen.getByRole("button", { name: "Add event" }));

    expect(onSubmit).toHaveBeenCalledWith({
      code: "JAZZ-01",
      name: "Jazz by the Bay",
      venue: "NCPA, Mumbai",
      category: "concert",
      dateTime: new Date("2030-03-01T19:00").toISOString(),
      ticketPrice: 999.5,
      seatsAvailable: 150,
    });
  });

  it("starts from the existing values when editing", () => {
    render(<EventForm initial={makeEvent()} submitLabel="Save changes" onSubmit={vi.fn()} />);

    expect(screen.getByLabelText("Event code")).toHaveValue("ROCK-2030");
    expect(screen.getByLabelText("Name")).toHaveValue("Rock Night");
    expect(screen.getByLabelText("Seats available")).toHaveValue(120);
  });

  it("shows the server's error, such as a duplicate code", async () => {
    const onSubmit = vi.fn().mockRejectedValue(new Error('An event with code "ROCK-2030" already exists'));
    render(<EventForm initial={makeEvent()} submitLabel="Save changes" onSubmit={onSubmit} />);

    await userEvent.click(screen.getByRole("button", { name: "Save changes" }));

    expect(await screen.findByRole("alert")).toHaveTextContent('An event with code "ROCK-2030" already exists');
  });
});
