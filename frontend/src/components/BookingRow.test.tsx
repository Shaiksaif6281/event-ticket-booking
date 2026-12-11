import { render, screen } from "@testing-library/react";
import userEvent from "@testing-library/user-event";
import { NOW, makeBooking } from "../test/fixtures";
import { BookingRow } from "./BookingRow";

describe("BookingRow", () => {
  it("shows the event, ticket count, total paid and status", () => {
    render(<BookingRow booking={makeBooking()} now={NOW} onCancel={vi.fn()} />);

    expect(screen.getByRole("heading", { name: "Rock Night" })).toBeInTheDocument();
    expect(screen.getByText("2 tickets")).toBeInTheDocument();
    expect(screen.getByText("₹2,999")).toBeInTheDocument();
    expect(screen.getByText("Confirmed")).toBeInTheDocument();
  });

  it("cancels after the user confirms", async () => {
    const onCancel = vi.fn().mockResolvedValue(undefined);
    render(<BookingRow booking={makeBooking()} now={NOW} onCancel={onCancel} />);

    await userEvent.click(screen.getByRole("button", { name: "Cancel booking" }));
    expect(onCancel).not.toHaveBeenCalled();
    await userEvent.click(screen.getByRole("button", { name: "Yes, cancel" }));

    expect(onCancel).toHaveBeenCalledWith(7);
  });

  it("has no cancel button for a cancelled booking", () => {
    render(
      <BookingRow
        booking={makeBooking({ status: "cancelled", cancelledAt: "2029-12-21T08:00:00.000Z" })}
        now={NOW}
        onCancel={vi.fn()}
      />,
    );

    expect(screen.getByText("Cancelled")).toBeInTheDocument();
    expect(screen.queryByRole("button", { name: "Cancel booking" })).not.toBeInTheDocument();
  });

  it("has no cancel button once the event has started", () => {
    const booking = makeBooking();
    booking.event.dateTime = "2030-01-01T09:00:00.000Z";
    render(<BookingRow booking={booking} now={NOW} onCancel={vi.fn()} />);

    expect(screen.queryByRole("button", { name: "Cancel booking" })).not.toBeInTheDocument();
  });
});
