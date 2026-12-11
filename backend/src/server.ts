import "dotenv/config";
import { createApp } from "./app";
import { createDatabase } from "./db/database";
import { ensureAdmin } from "./services/adminSeeder";

const port = Number(process.env.PORT ?? 4000);
const jwtSecret = process.env.JWT_SECRET;
if (!jwtSecret) {
  throw new Error("JWT_SECRET must be set (see .env.example)");
}

const db = createDatabase(process.env.DATABASE_FILE ?? "./data/events.db");
ensureAdmin(db, {
  name: process.env.ADMIN_NAME ?? "Admin",
  email: process.env.ADMIN_EMAIL ?? "admin@example.com",
  password: process.env.ADMIN_PASSWORD ?? "Admin@12345",
});

const app = createApp({
  db,
  jwtSecret,
  jwtExpiresIn: process.env.JWT_EXPIRES_IN,
  corsOrigin: process.env.CORS_ORIGIN,
});

app.listen(port, () => {
  console.log(`Event Ticket Booking API listening on http://localhost:${port}`);
});
