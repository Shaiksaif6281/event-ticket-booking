import { apiRequest } from "./client";
import type { AuthResponse, Booking, EventFilters, EventInput, EventItem } from "./types";

const toQuery = (filters: EventFilters) => {
  const params = new URLSearchParams();
  for (const [key, value] of Object.entries(filters)) {
    if (value !== undefined && value !== "") params.set(key, String(value));
  }
  const query = params.toString();
  return query ? `?${query}` : "";
};

/** One function per backend endpoint. Kept as an object so tests can spy on it. */
export const api = {
  register: (body: { name: string; email: string; password: string }) =>
    apiRequest<AuthResponse>("/api/auth/register", { method: "POST", body }),
  login: (body: { email: string; password: string }) =>
    apiRequest<AuthResponse>("/api/auth/login", { method: "POST", body }),

  listEvents: (token: string) => apiRequest<EventItem[]>("/api/events", { token }),
  searchEvents: (token: string, filters: EventFilters) =>
    apiRequest<EventItem[]>(`/api/events/search${toQuery(filters)}`, { token }),
  getEvent: (token: string, id: number) => apiRequest<EventItem>(`/api/events/${id}`, { token }),
  createEvent: (token: string, body: EventInput) =>
    apiRequest<EventItem>("/api/events", { method: "POST", body, token }),
  updateEvent: (token: string, id: number, body: Partial<EventInput>) =>
    apiRequest<EventItem>(`/api/events/${id}`, { method: "PUT", body, token }),
  deleteEvent: (token: string, id: number) => apiRequest<void>(`/api/events/${id}`, { method: "DELETE", token }),
  addSeats: (token: string, id: number, seats: number) =>
    apiRequest<EventItem>(`/api/events/${id}/add-seats`, { method: "POST", body: { seats }, token }),

  bookTickets: (token: string, eventId: number, tickets: number) =>
    apiRequest<Booking>(`/api/events/${eventId}/book`, { method: "POST", body: { tickets }, token }),
  myBookings: (token: string) => apiRequest<Booking[]>("/api/bookings/me", { token }),
  cancelBooking: (token: string, bookingId: number) =>
    apiRequest<Booking>(`/api/bookings/${bookingId}/cancel`, { method: "POST", token }),
};
