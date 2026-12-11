import { ZodType, ZodTypeDef } from "zod";
import { ValidationError } from "../errors/AppError";

/**
 * Parses `input` with a zod schema and throws a ValidationError carrying the first
 * readable problem (e.g. "email: Invalid email address") when it does not match.
 */
export function validate<T>(schema: ZodType<T, ZodTypeDef, unknown>, input: unknown): T {
  const result = schema.safeParse(input);
  if (!result.success) {
    const issue = result.error.issues[0];
    const field = issue.path.join(".");
    throw new ValidationError(field ? `${field}: ${issue.message}` : issue.message);
  }
  return result.data;
}
