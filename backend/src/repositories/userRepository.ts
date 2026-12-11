import { DB } from "../db/database";
import { Role, UserRecord } from "../types/domain";

interface UserRow {
  id: number;
  name: string;
  email: string;
  password_hash: string;
  role: Role;
}

const toUser = (row: UserRow): UserRecord => ({
  id: row.id,
  name: row.name,
  email: row.email,
  role: row.role,
  passwordHash: row.password_hash,
});

/** Data access for users. Knows SQL, knows nothing about HTTP or business rules. */
export class UserRepository {
  constructor(private readonly db: DB) {}

  findByEmail(email: string): UserRecord | undefined {
    const row = this.db.prepare("SELECT * FROM users WHERE email = ?").get(email) as UserRow | undefined;
    return row && toUser(row);
  }

  findById(id: number): UserRecord | undefined {
    const row = this.db.prepare("SELECT * FROM users WHERE id = ?").get(id) as UserRow | undefined;
    return row && toUser(row);
  }

  create(input: { name: string; email: string; passwordHash: string; role?: Role }): UserRecord {
    const result = this.db
      .prepare("INSERT INTO users (name, email, password_hash, role) VALUES (?, ?, ?, ?)")
      .run(input.name, input.email, input.passwordHash, input.role ?? "user");
    return this.findById(Number(result.lastInsertRowid))!;
  }
}
