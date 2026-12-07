// OWNER: auth agent. Signatures are a contract: do not change them.
import type { DB } from "@/db/types";
import type { User } from "@/db/schema";

/** Trim + lowercase; ValidationError if not a plausible email. */
export function normalizeEmail(email: string): string { throw new Error("not implemented"); }
/** Creates the user on first use; name defaults to the capitalized local part ("alice@x.com" -> "Alice"). */
export async function findOrCreateUserByEmail(db: DB, email: string): Promise<User> { throw new Error("not implemented"); }
export async function getUserById(db: DB, id: string): Promise<User | null> { throw new Error("not implemented"); }
