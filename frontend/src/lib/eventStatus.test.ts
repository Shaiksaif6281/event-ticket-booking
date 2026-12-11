import { NOW, makeBooking, makeEvent } from "../test/fixtures";
import { canCancel, hasStarted, isSoldOut, seatsLabel } from "./eventStatus";

describe("event status helpers", () => {
  it("knows when an event is sold out", () => {
    expect(isSoldOut(makeEvent({ seatsAvailable: 0 }))).toBe(true);
    expect(isSoldOut(makeEvent({ seatsAvailable: 1 }))).toBe(false);
  });

  it("treats an event as started at its exact start time", () => {
    expect(hasStarted(makeEvent({ dateTime: NOW.toISOString() }), NOW)).toBe(true);
    expect(hasStarted(makeEvent({ dateTime: "2030-01-01T10:00:01.000Z" }), NOW)).toBe(false);
  });

  it("describes seat availability in words", () => {
    expect(seatsLabel(0)).toBe("Sold out");
    expect(seatsLabel(1)).toBe("Only 1 seat left");
    expect(seatsLabel(7)).toBe("Only 7 seats left");
    expect(seatsLabel(120)).toBe("120 seats left");
  });

  it("allows cancelling only confirmed bookings for events that have not started", () => {
    expect(canCancel(makeBooking(), NOW)).toBe(true);
    expect(canCancel(makeBooking({ status: "cancelled" }), NOW)).toBe(false);
    const started = makeBooking();
    started.event.dateTime = "2030-01-01T09:00:00.000Z";
    expect(canCancel(started, NOW)).toBe(false);
  });
});
