import express, { Express } from "express";
import cors from "cors";
import { DB } from "./db/database";
import { errorHandler, notFoundHandler } from "./middleware/errorHandler";
import { authenticate } from "./middleware/auth";
import { EventRepository } from "./repositories/eventRepository";
import { UserRepository } from "./repositories/userRepository";
import { authRoutes } from "./routes/authRoutes";
import { eventRoutes } from "./routes/eventRoutes";
import { AuthService } from "./services/authService";
import { EventService } from "./services/eventService";
import { TokenService } from "./services/tokenService";
import { Clock } from "./types/domain";

export interface AppOptions {
  db: DB;
  jwtSecret: string;
  jwtExpiresIn?: string;
  corsOrigin?: string;
  /** Injectable clock so time-based rules (past events) can be tested deterministically. */
  now?: Clock;
}

/** Composition root: wires repositories, services and routes into an Express app. */
export function createApp(options: AppOptions): Express {
  const users = new UserRepository(options.db);
  const tokens = new TokenService(options.jwtSecret, options.jwtExpiresIn);
  const auth = new AuthService(users, tokens);
  const now: Clock = options.now ?? (() => new Date());
  const eventService = new EventService(new EventRepository(options.db), now);
  const requireAuth = authenticate(tokens);

  const app = express();
  app.use(cors({ origin: options.corsOrigin ?? "*" }));
  app.use(express.json());

  app.get("/api/health", (_req, res) => {
    res.json({ status: "ok" });
  });

  app.use("/api/auth", authRoutes(auth));
  app.use("/api/events", requireAuth, eventRoutes(eventService));

  app.use(notFoundHandler);
  app.use(errorHandler);
  return app;
}
