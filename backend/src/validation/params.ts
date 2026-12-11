import { NotFoundError } from "../errors/AppError";

/** Parses a positive integer route id. Anything else cannot match a row, so it is a 404. */
export function parseId(raw: string): number {
  const id = Number(raw);
  if (!Number.isInteger(id) || id <= 0) throw new NotFoundError();
  return id;
}
