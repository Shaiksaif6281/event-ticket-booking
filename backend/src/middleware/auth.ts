import { RequestHandler } from "express";
import { ForbiddenError, UnauthorizedError } from "../errors/AppError";
import { TokenService } from "../services/tokenService";

/** Requires a valid "Authorization: Bearer <jwt>" header and attaches `req.user`. */
export function authenticate(tokens: TokenService): RequestHandler {
  return (req, _res, next) => {
    const header = req.headers.authorization ?? "";
    const [scheme, token] = header.split(" ");
    const payload = scheme === "Bearer" && token ? tokens.verify(token) : null;
    if (!payload) {
      next(new UnauthorizedError());
      return;
    }
    req.user = { id: payload.sub, role: payload.role };
    next();
  };
}

/** Must run after `authenticate`. Lets only admins through. */
export const requireAdmin: RequestHandler = (req, _res, next) => {
  next(req.user?.role === "admin" ? undefined : new ForbiddenError("Admin access required"));
};
