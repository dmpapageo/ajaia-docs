/** Domain errors. Route handlers / server actions map these to HTTP status + user-facing message. */
export class AppError extends Error {
  constructor(message: string, readonly status: number) { super(message); this.name = new.target.name; }
}
export class ValidationError extends AppError { constructor(m: string) { super(m, 400); } }
export class UnauthorizedError extends AppError { constructor(m = "Please sign in") { super(m, 401); } }
export class ForbiddenError extends AppError { constructor(m = "You don't have access to this document") { super(m, 403); } }
export class NotFoundError extends AppError { constructor(m = "Document not found") { super(m, 404); } }
