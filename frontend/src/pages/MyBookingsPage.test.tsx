import { screen } from "@testing-library/react";
import userEvent from "@testing-library/user-event";
import { api } from "../api/endpoints";
import { makeBooking } from "../test/fixtures";
import { renderWithApp } from "../test/renderWithApp";
import { MyBookingsPage } from "./MyBookingsPage";

describe("MyBookingsPage", () => {
  afterEach(() => vi.restoreAllMocks());

  it("invites the user to browse events when there are no bookings", async () => {
    vi.spyOn(api, "myBookings").mockResolvedValue([]);
    renderWithApp(<MyBookingsPage />, { path: "/bookings" });

    expect(await screen.findByText("You haven't booked anything yet.")).toBeInTheDocument();
    expect(screen.getByRole("link", { name: "Browse events" })).toBeInTheDocument();
  });

  it("cancels a booking and shows it as cancelled", async () => {
    const booking = makeBooking({ event: { ...makeBooking().event, dateTime: "2099-01-01T10:00:00.000Z" } });
    vi.spyOn(api, "myBookings").mockResolvedValue([booking]);
    const cancel = vi
      .spyOn(api, "cancelBooking")
      .mockResolvedValue({ ...booking, status: "cancelled", cancelledAt: "2030-01-01T00:00:00.000Z" });
    renderWithApp(<MyBookingsPage />, { path: "/bookings" });

    await userEvent.click(await screen.findByRole("button", { name: "Cancel booking" }));
    await userEvent.click(screen.getByRole("button", { name: "Yes, cancel" }));

    expect(cancel).toHaveBeenCalledWith("jwt", booking.id);
    expect(await screen.findByText("Cancelled")).toBeInTheDocument();
  });
});
