/** Database schema. Every statement is idempotent so it can run on each start-up. */
export const SCHEMA = `
CREATE TABLE IF NOT EXISTS users (
  id            INTEGER PRIMARY KEY AUTOINCREMENT,
  name          TEXT    NOT NULL,
  email         TEXT    NOT NULL UNIQUE,
  password_hash TEXT    NOT NULL,
  role          TEXT    NOT NULL DEFAULT 'user' CHECK (role IN ('user', 'admin')),
  created_at    TEXT    NOT NULL DEFAULT (strftime('%Y-%m-%dT%H:%M:%fZ', 'now'))
);
CREATE TABLE IF NOT EXISTS events (
  id               INTEGER PRIMARY KEY AUTOINCREMENT,
  code             TEXT    NOT NULL UNIQUE,
  name             TEXT    NOT NULL,
  venue            TEXT    NOT NULL,
  category         TEXT    NOT NULL,
  date_time        TEXT    NOT NULL,              -- ISO-8601 UTC, so text order = time order
  price_cents      INTEGER NOT NULL CHECK (price_cents >= 0),
  seats_available  INTEGER NOT NULL CHECK (seats_available >= 0),
  created_at       TEXT    NOT NULL DEFAULT (strftime('%Y-%m-%dT%H:%M:%fZ', 'now'))
);
CREATE INDEX IF NOT EXISTS idx_events_date_time ON events (date_time);

CREATE TABLE IF NOT EXISTS bookings (
  id                INTEGER PRIMARY KEY AUTOINCREMENT,
  user_id           INTEGER NOT NULL REFERENCES users (id) ON DELETE CASCADE,
  event_id          INTEGER NOT NULL REFERENCES events (id) ON DELETE CASCADE,
  tickets           INTEGER NOT NULL CHECK (tickets >= 1),
  unit_price_cents  INTEGER NOT NULL,   -- ticket price at the moment of booking
  total_cents       INTEGER NOT NULL,
  status            TEXT    NOT NULL DEFAULT 'confirmed' CHECK (status IN ('confirmed', 'cancelled')),
  booked_at         TEXT    NOT NULL,
  cancelled_at      TEXT
);
CREATE INDEX IF NOT EXISTS idx_bookings_user ON bookings (user_id, booked_at);
`;
