export type Role = "user" | "admin";

/** A user as exposed by the API (never includes the password hash). */
export interface PublicUser {
  id: number;
  name: string;
  email: string;
  role: Role;
}

export interface UserRecord extends PublicUser {
  passwordHash: string;
}
