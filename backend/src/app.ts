import express, { Express } from "express";
import cors from "cors";
import { DB } from "./db/database";
import { errorHandler, notFoundHandler } from "./middleware/errorHandler";
import { authenticate } from "./middleware/auth";
import { BookingRepository } from "./repositories/bookingRepository";
import { EventRepository } from "./repositories/eventRepository";
import { UserRepository } from "./repositories/userRepository";
import { authRoutes } from "./routes/authRoutes";
import { bookingRoutes, eventBookingRoutes } from "./routes/bookingRoutes";
import { eventRoutes } from "./routes/eventRoutes";
import { AuthService } from "./services/authService";
import { BookingService } from "./services/bookingService";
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
  const eventRepository = new EventRepository(options.db);
  const eventService = new EventService(eventRepository, now);
  const bookingService = new BookingService(new BookingRepository(options.db), eventRepository, now);
  const requireAuth = authenticate(tokens);

  const app = express();
  app.use(cors({ origin: options.corsOrigin ?? "*" }));
  app.use(express.json());

  app.get("/api/health", (_req, res) => {
    res.json({ status: "ok" });
  });

  app.use("/api/auth", authRoutes(auth));
  app.use("/api/events", requireAuth, eventBookingRoutes(bookingService), eventRoutes(eventService));
  app.use("/api/bookings", requireAuth, bookingRoutes(bookingService));

  app.use(notFoundHandler);
  app.use(errorHandler);
  return app;
}
