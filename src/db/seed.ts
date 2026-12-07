import { users } from "./schema";
import type { DB } from "./types";

export const SEED_USERS = [
  { email: "alice@example.com", name: "Alice Anderson" },
  { email: "bob@example.com", name: "Bob Brown" },
  { email: "carol@example.com", name: "Carol Chen" },
] as const;

/** Idempotent: ensures the three demo accounts exist. */
export async function seed(db: DB): Promise<void> {
  await db.insert(users).values([...SEED_USERS]).onConflictDoNothing({ target: users.email });
}
