import type { Booking, EventItem } from "../api/types";

export const isSoldOut = (event: Pick<EventItem, "seatsAvailable">) => event.seatsAvailable <= 0;

/** An event counts as started from its exact start time onwards (same rule as the API). */
export const hasStarted = (event: Pick<EventItem, "dateTime">, now: Date) => new Date(event.dateTime) <= now;

export function seatsLabel(seats: number): string {
  if (seats <= 0) return "Sold out";
  if (seats === 1) return "Only 1 seat left";
  if (seats <= 10) return `Only ${seats} seats left`;
  return `${seats} seats left`;
}

export const canCancel = (booking: Booking, now: Date) =>
  booking.status === "confirmed" && !hasStarted(booking.event, now);
