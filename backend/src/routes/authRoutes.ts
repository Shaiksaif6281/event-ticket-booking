import { Router } from "express";
import { AuthService } from "../services/authService";
import { loginSchema, registerSchema } from "../validation/authSchemas";
import { validate } from "../validation/validate";

export function authRoutes(auth: AuthService): Router {
  const router = Router();

  router.post("/register", (req, res) => {
    const input = validate(registerSchema, req.body);
    res.status(201).json(auth.register(input));
  });

  router.post("/login", (req, res) => {
    const input = validate(loginSchema, req.body);
    res.json(auth.login(input));
  });

  return router;
}
