/** Types mirroring the backend's JSON responses. */
export type Role = "user" | "admin";

export interface User {
  id: number;
  name: string;
  email: string;
  role: Role;
}

export interface AuthResponse {
  token: string;
  user: User;
}

export const CATEGORIES = ["concert", "conference", "sports", "theatre", "comedy", "workshop", "other"] as const;
export type Category = (typeof CATEGORIES)[number];

export interface EventItem {
  id: number;
  code: string;
  name: string;
  venue: string;
  category: Category;
  dateTime: string;
  ticketPrice: number;
  seatsAvailable: number;
}

export type EventInput = Omit<EventItem, "id">;

export interface Booking {
  id: number;
  tickets: number;
  ticketPrice: number;
  totalPrice: number;
  status: "confirmed" | "cancelled";
  bookedAt: string;
  cancelledAt: string | null;
  event: Pick<EventItem, "id" | "code" | "name" | "venue" | "category" | "dateTime">;
}

export interface EventFilters {
  name?: string;
  venue?: string;
  category?: Category | "";
  from?: string;
  to?: string;
  minPrice?: string;
  maxPrice?: string;
}
