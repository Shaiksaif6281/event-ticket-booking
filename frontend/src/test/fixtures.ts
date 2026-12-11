import type { Booking, EventItem } from "../api/types";

export const NOW = new Date("2030-01-01T10:00:00.000Z");

export function makeEvent(overrides: Partial<EventItem> = {}): EventItem {
  return {
    id: 1,
    code: "ROCK-2030",
    name: "Rock Night",
    venue: "Palace Grounds, Bengaluru",
    category: "concert",
    dateTime: "2030-02-01T13:30:00.000Z",
    ticketPrice: 1499.5,
    seatsAvailable: 120,
    ...overrides,
  };
}

export function makeBooking(overrides: Partial<Booking> = {}): Booking {
  return {
    id: 7,
    tickets: 2,
    ticketPrice: 1499.5,
    totalPrice: 2999,
    status: "confirmed",
    bookedAt: "2029-12-20T08:00:00.000Z",
    cancelledAt: null,
    event: {
      id: 1,
      code: "ROCK-2030",
      name: "Rock Night",
      venue: "Palace Grounds, Bengaluru",
      category: "concert",
      dateTime: "2030-02-01T13:30:00.000Z",
    },
    ...overrides,
  };
}
