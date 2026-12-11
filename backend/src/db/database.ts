import Database from "better-sqlite3";
import fs from "node:fs";
import path from "node:path";
import { SCHEMA } from "./schema";

export type DB = Database.Database;

/**
 * Opens (or creates) the SQLite database and makes sure the schema exists.
 * Pass ":memory:" for an isolated database (used by the tests).
 */
export function createDatabase(filename: string): DB {
  if (filename !== ":memory:") {
    fs.mkdirSync(path.dirname(path.resolve(filename)), { recursive: true });
  }
  const db = new Database(filename);
  db.pragma("journal_mode = WAL");
  db.pragma("foreign_keys = ON");
  db.exec(SCHEMA);
  return db;
}
