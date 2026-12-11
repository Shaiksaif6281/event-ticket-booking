import { z } from "zod";
import { EVENT_CATEGORIES } from "../types/domain";

const isoDate = z
  .string()
  .refine((value) => !Number.isNaN(Date.parse(value)), "Must be a valid date and time")
  .transform((value) => new Date(value).toISOString());

export const eventFields = {
  code: z
    .string()
    .trim()
    .min(1, "Event code is required")
    .max(30)
    .regex(/^[A-Za-z0-9-_]+$/, "Use only letters, numbers, - and _")
    .transform((code) => code.toUpperCase()),
  name: z.string().trim().min(1, "Name is required").max(150),
  venue: z.string().trim().min(1, "Venue is required").max(150),
  category: z.enum(EVENT_CATEGORIES, {
    errorMap: () => ({ message: `Category must be one of: ${EVENT_CATEGORIES.join(", ")}` }),
  }),
  dateTime: isoDate,
  ticketPrice: z.number().nonnegative("Ticket price cannot be negative").max(1_000_000),
  seatsAvailable: z.number().int("Seats must be a whole number").nonnegative("Seats cannot be negative"),
};

export const createEventSchema = z.object(eventFields);

export type EventInput = z.infer<typeof createEventSchema>;
