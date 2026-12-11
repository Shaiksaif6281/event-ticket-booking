import bcrypt from "bcryptjs";
import { DB } from "../db/database";
import { UserRepository } from "../repositories/userRepository";

/**
 * Creates the admin account if it does not exist yet. Admins cannot self-register,
 * so this runs on server start-up using credentials from the environment.
 */
export function ensureAdmin(db: DB, admin: { name: string; email: string; password: string }): void {
  const users = new UserRepository(db);
  const email = admin.email.trim().toLowerCase();
  if (users.findByEmail(email)) return;
  users.create({ name: admin.name, email, passwordHash: bcrypt.hashSync(admin.password, 10), role: "admin" });
}
