import express, { Express } from "express";
import cors from "cors";
import { DB } from "./db/database";
import { errorHandler, notFoundHandler } from "./middleware/errorHandler";

export interface AppOptions {
  db: DB;
  jwtSecret: string;
  jwtExpiresIn?: string;
  corsOrigin?: string;
  /** Injectable clock so time-based rules (past events) can be tested deterministically. */
  now?: () => Date;
}

/** Composition root: wires repositories, services and routes into an Express app. */
export function createApp(options: AppOptions): Express {
  const app = express();
  app.use(cors({ origin: options.corsOrigin ?? "*" }));
  app.use(express.json());

  app.get("/api/health", (_req, res) => {
    res.json({ status: "ok" });
  });

  app.use(notFoundHandler);
  app.use(errorHandler);
  return app;
}
