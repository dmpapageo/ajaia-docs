// OWNER: auth agent. Signatures are a contract: do not change them.
// HMAC-signed cookie holding the user id (SESSION_SECRET env; dev fallback with a warning).
import type { User } from "@/db/schema";

export const SESSION_COOKIE = "ajaia_session";
export function signSessionToken(userId: string, secret: string): string { throw new Error("not implemented"); }
/** Returns the userId, or null if the token is malformed or tampered. */
export function verifySessionToken(token: string, secret: string): string | null { throw new Error("not implemented"); }
/** Reads the cookie via next/headers; null when signed out or user no longer exists. */
export async function getCurrentUser(): Promise<User | null> { throw new Error("not implemented"); }
/** Redirects to /login when signed out. */
export async function requireUser(): Promise<User> { throw new Error("not implemented"); }
/** Sets / clears the session cookie (httpOnly, sameSite=lax, secure in prod). */
export async function startSession(userId: string): Promise<void> { throw new Error("not implemented"); }
export async function endSession(): Promise<void> { throw new Error("not implemented"); }
