// OWNER: auth agent. Signatures are a contract: do not change them.
import { eq } from "drizzle-orm";
import type { DB } from "@/db/types";
import { users, type User } from "@/db/schema";
import { ValidationError } from "./errors";

const EMAIL_RE = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;
const UUID_RE = /^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/i;

/** Trim + lowercase; ValidationError if not a plausible email. */
export function normalizeEmail(email: string): string {
  const normalized = email.trim().toLowerCase();
  if (normalized.length > 254 || !EMAIL_RE.test(normalized)) {
    throw new ValidationError("Please enter a valid email address");
  }
  return normalized;
}

function defaultName(email: string): string {
  const local = email.split("@")[0];
  return local.charAt(0).toUpperCase() + local.slice(1);
}

/** Creates the user on first use; name defaults to the capitalized local part ("alice@x.com" -> "Alice"). */
export async function findOrCreateUserByEmail(db: DB, email: string): Promise<User> {
  const normalized = normalizeEmail(email);
  await db
    .insert(users)
    .values({ email: normalized, name: defaultName(normalized) })
    .onConflictDoNothing({ target: users.email });
  const [user] = await db.select().from(users).where(eq(users.email, normalized)).limit(1);
  return user;
}

export async function getUserById(db: DB, id: string): Promise<User | null> {
  if (!UUID_RE.test(id)) return null;
  const [user] = await db.select().from(users).where(eq(users.id, id)).limit(1);
  return user ?? null;
}
