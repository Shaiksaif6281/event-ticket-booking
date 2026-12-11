export type Role = "user" | "admin";

/** A user as exposed by the API (never includes the password hash). */
export interface PublicUser {
  id: number;
  name: string;
  email: string;
  role: Role;
}

export interface UserRecord extends PublicUser {
  passwordHash: string;
}

export const EVENT_CATEGORIES = ["concert", "conference", "sports", "theatre", "comedy", "workshop", "other"] as const;
export type EventCategory = (typeof EVENT_CATEGORIES)[number];

/** An event as exposed by the API. Prices are in rupees; the database stores paise. */
export interface Event {
  id: number;
  code: string;
  name: string;
  venue: string;
  category: EventCategory;
  dateTime: string;
  ticketPrice: number;
  seatsAvailable: number;
}

/** Returns the current time. Injected everywhere "now" matters so tests can control it. */
export type Clock = () => Date;
