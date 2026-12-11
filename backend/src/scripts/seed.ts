/**
 * Fills the database with sample upcoming events so the app has something to show.
 * Usage: npm run seed  (safe to re-run: events whose code already exists are skipped)
 */
import "dotenv/config";
import { createDatabase } from "../db/database";
import { EventRepository } from "../repositories/eventRepository";
import { ensureAdmin } from "../services/adminSeeder";
import { EventInput } from "../validation/eventSchemas";

const daysFromNow = (days: number, hourUtc: number) => {
  const d = new Date();
  d.setUTCDate(d.getUTCDate() + days);
  d.setUTCHours(hourUtc, 30, 0, 0);
  return d.toISOString();
};

const samples: EventInput[] = [
  {
    code: "ARIJIT-BLR",
    name: "Arijit Singh Live",
    venue: "Palace Grounds, Bengaluru",
    category: "concert",
    dateTime: daysFromNow(12, 13),
    ticketPrice: 2499,
    seatsAvailable: 250,
  },
  {
    code: "REACTCONF-IN",
    name: "React India Conference",
    venue: "HICC, Hyderabad",
    category: "conference",
    dateTime: daysFromNow(20, 4),
    ticketPrice: 3999,
    seatsAvailable: 400,
  },
  {
    code: "IPL-MI-CSK",
    name: "Mumbai Indians vs Chennai Super Kings",
    venue: "Wankhede Stadium, Mumbai",
    category: "sports",
    dateTime: daysFromNow(30, 14),
    ticketPrice: 1200,
    seatsAvailable: 1000,
  },
  {
    code: "HAMLET-PRITHVI",
    name: "Hamlet",
    venue: "Prithvi Theatre, Mumbai",
    category: "theatre",
    dateTime: daysFromNow(6, 13),
    ticketPrice: 650,
    seatsAvailable: 4,
  },
  {
    code: "STANDUP-DEL",
    name: "Late Night Stand-up",
    venue: "The Laugh Store, New Delhi",
    category: "comedy",
    dateTime: daysFromNow(9, 15),
    ticketPrice: 799,
    seatsAvailable: 0,
  },
  {
    code: "TDD-WORKSHOP",
    name: "Test-Driven Development Workshop",
    venue: "Incubyte Office, Pune",
    category: "workshop",
    dateTime: daysFromNow(15, 5),
    ticketPrice: 0,
    seatsAvailable: 40,
  },
  {
    code: "SUNBURN-GOA",
    name: "Sunburn Festival Night",
    venue: "Vagator, Goa",
    category: "concert",
    dateTime: daysFromNow(45, 12),
    ticketPrice: 3500,
    seatsAvailable: 800,
  },
  {
    code: "ISL-FINAL",
    name: "ISL Final",
    venue: "Salt Lake Stadium, Kolkata",
    category: "sports",
    dateTime: daysFromNow(60, 13),
    ticketPrice: 900,
    seatsAvailable: 2000,
  },
];

const db = createDatabase(process.env.DATABASE_FILE ?? "./data/events.db");
ensureAdmin(db, {
  name: process.env.ADMIN_NAME ?? "Admin",
  email: process.env.ADMIN_EMAIL ?? "admin@example.com",
  password: process.env.ADMIN_PASSWORD ?? "Admin@12345",
});
const events = new EventRepository(db);
let created = 0;
for (const sample of samples) {
  if (!events.findByCode(sample.code)) {
    events.create(sample);
    created++;
  }
}
console.log(`Seeded ${created} new event(s). Admin login: ${process.env.ADMIN_EMAIL ?? "admin@example.com"}`);
