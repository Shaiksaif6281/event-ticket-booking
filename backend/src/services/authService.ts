import bcrypt from "bcryptjs";
import { ConflictError, UnauthorizedError } from "../errors/AppError";
import { UserRepository } from "../repositories/userRepository";
import { PublicUser, UserRecord } from "../types/domain";
import { LoginInput, RegisterInput } from "../validation/authSchemas";
import { TokenService } from "./tokenService";

const BCRYPT_ROUNDS = 10;

export interface AuthResult {
  token: string;
  user: PublicUser;
}

export const toPublicUser = ({ passwordHash: _hash, ...user }: UserRecord): PublicUser => user;

/** Registration and login. Every self-registered account is a regular user. */
export class AuthService {
  constructor(
    private readonly users: UserRepository,
    private readonly tokens: TokenService,
  ) {}

  register(input: RegisterInput): AuthResult {
    if (this.users.findByEmail(input.email)) {
      throw new ConflictError("EMAIL_TAKEN", "An account with this email already exists");
    }
    const passwordHash = bcrypt.hashSync(input.password, BCRYPT_ROUNDS);
    const user = this.users.create({ name: input.name, email: input.email, passwordHash, role: "user" });
    return this.issue(user);
  }

  login(input: LoginInput): AuthResult {
    const user = this.users.findByEmail(input.email);
    // Same message for unknown email and wrong password so accounts cannot be enumerated.
    if (!user || !bcrypt.compareSync(input.password, user.passwordHash)) {
      throw new UnauthorizedError("Invalid email or password");
    }
    return this.issue(user);
  }

  private issue(user: UserRecord): AuthResult {
    return { token: this.tokens.sign({ sub: user.id, role: user.role }), user: toPublicUser(user) };
  }
}
