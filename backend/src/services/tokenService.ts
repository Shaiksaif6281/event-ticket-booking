import jwt, { SignOptions } from "jsonwebtoken";
import { Role } from "../types/domain";

export interface TokenPayload {
  sub: number;
  role: Role;
}

/** Issues and verifies JWTs. Isolated so the signing details live in one place. */
export class TokenService {
  constructor(
    private readonly secret: string,
    private readonly expiresIn: string = "1d",
  ) {}

  sign(payload: TokenPayload): string {
    return jwt.sign({ role: payload.role }, this.secret, {
      subject: String(payload.sub),
      expiresIn: this.expiresIn,
    } as SignOptions);
  }

  /** Returns the payload, or null when the token is missing, malformed, tampered with or expired. */
  verify(token: string): TokenPayload | null {
    try {
      const decoded = jwt.verify(token, this.secret) as jwt.JwtPayload;
      return { sub: Number(decoded.sub), role: decoded.role as Role };
    } catch {
      return null;
    }
  }
}
