import { Prisma } from "@prisma/client";
import { ConflictError, NotFoundError } from "./errors";

/**
 * Translates well-known Prisma errors into application errors and rethrows.
 * Always throws, so callers can use it as the last statement in a catch block.
 */
export function rethrowPrismaError(err: unknown, resource: string): never {
  if (err instanceof Prisma.PrismaClientKnownRequestError) {
    if (err.code === "P2002") {
      const target = (err.meta?.target as string[] | undefined)?.join(", ") ?? "field";
      throw new ConflictError(`A ${resource.toLowerCase()} with this ${target} already exists`);
    }
    if (err.code === "P2025") throw new NotFoundError(resource);
  }
  throw err;
}
