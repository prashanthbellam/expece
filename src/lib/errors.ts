/**
 * Domain errors carry user-safe messages. Anything else thrown by the data
 * layer is logged server-side and surfaced as a generic failure.
 */
export class DomainError extends Error {
  constructor(message: string) {
    super(message);
    this.name = "DomainError";
  }
}

export class InsufficientBalanceError extends DomainError {
  constructor(chunkName: string, available: string, requested: string) {
    super(
      `Insufficient balance in "${chunkName}": available ${available}, requested ${requested}.`
    );
    this.name = "InsufficientBalanceError";
  }
}

export class InsufficientUnallocatedError extends DomainError {
  constructor(available: string, requested: string) {
    super(`You only have ${available} available to allocate (requested ${requested}).`);
    this.name = "InsufficientUnallocatedError";
  }
}

export class NotFoundError extends DomainError {
  constructor(entity: string) {
    super(`${entity} not found.`);
    this.name = "NotFoundError";
  }
}

export class UnauthorizedError extends DomainError {
  constructor() {
    super("You must be signed in to perform this action.");
    this.name = "UnauthorizedError";
  }
}

/** Result shape returned by all server actions. */
export type ActionResult =
  | { ok: true; message?: string }
  | { ok: false; error: string; fieldErrors?: Record<string, string[]> };

export function toActionError(err: unknown): ActionResult {
  if (err instanceof DomainError) {
    return { ok: false, error: err.message };
  }
  console.error("Unexpected error in server action:", err);
  return { ok: false, error: "Something went wrong. Please try again." };
}
