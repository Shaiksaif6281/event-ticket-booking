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

export const updateEventSchema = z
  .object(eventFields)
  .partial()
  .strict()
  .refine((value) => Object.keys(value).length > 0, "Provide at least one field to update");

export type EventUpdate = z.infer<typeof updateEventSchema>;

export const addSeatsSchema = z.object({
  seats: z
    .number({ invalid_type_error: "seats must be a number" })
    .int("seats must be a whole number")
    .min(1, "seats must be at least 1"),
});

const DATE_ONLY = /^\d{4}-\d{2}-\d{2}$/;

/** Query-string number: "" or missing means "no filter". */
const optionalAmount = z
  .string()
  .optional()
  .transform((v, ctx) => {
    if (v === undefined || v.trim() === "") return undefined;
    const n = Number(v);
    if (!Number.isFinite(n) || n < 0) {
      ctx.addIssue({ code: z.ZodIssueCode.custom, message: "Must be a non-negative number" });
      return z.NEVER;
    }
    return n;
  });

/** Query-string date. A plain "YYYY-MM-DD" means the start (or end) of that day in UTC. */
const optionalDate = (endOfDay: boolean) =>
  z
    .string()
    .optional()
    .transform((v, ctx) => {
      if (v === undefined || v.trim() === "") return undefined;
      const iso = DATE_ONLY.test(v) ? `${v}T${endOfDay ? "23:59:59.999" : "00:00:00.000"}Z` : v;
      const time = Date.parse(iso);
      if (Number.isNaN(time)) {
        ctx.addIssue({ code: z.ZodIssueCode.custom, message: "Must be a valid date" });
        return z.NEVER;
      }
      return new Date(time).toISOString();
    });

const optionalText = z
  .string()
  .optional()
  .transform((v) => (v && v.trim() ? v.trim() : undefined));

export const searchEventsSchema = z
  .object({
    name: optionalText,
    venue: optionalText,
    category: z.preprocess((v) => (v === "" ? undefined : v), eventFields.category.optional()),
    from: optionalDate(false),
    to: optionalDate(true),
    minPrice: optionalAmount,
    maxPrice: optionalAmount,
  })
  .refine((q) => q.minPrice === undefined || q.maxPrice === undefined || q.minPrice <= q.maxPrice, {
    message: "minPrice cannot be greater than maxPrice",
    path: ["minPrice"],
  })
  .refine((q) => !q.from || !q.to || q.from <= q.to, { message: "from cannot be after to", path: ["from"] });

export type EventSearch = z.infer<typeof searchEventsSchema>;
