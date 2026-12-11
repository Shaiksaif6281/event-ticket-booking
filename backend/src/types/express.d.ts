import { Role } from "./domain";

declare global {
  namespace Express {
    interface Request {
      /** Set by the `authenticate` middleware once the bearer token has been verified. */
      user?: { id: number; role: Role };
    }
  }
}

export {};
