import { createApp } from "../src/app";
import { createDatabase } from "../src/db/database";

/**
 * Builds a fresh app with its own SQLite database. Tests use SQLite's ":memory:"
 * mode (same engine and schema as the file the real server uses) so every test
 * starts from a clean, isolated state.
 */
export function createTestContext() {
  const db = createDatabase(":memory:");
  const app = createApp({ db, jwtSecret: "test-secret" });
  return { app, db };
}
