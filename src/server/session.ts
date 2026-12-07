// OWNER: auth agent. Signatures are a contract: do not change them.
// HMAC-signed cookie holding the user id (SESSION_SECRET env; dev fallback with a warning).
import { createHmac, timingSafeEqual } from "node:crypto";
import { cookies } from "next/headers";
import { redirect } from "next/navigation";
import { getDb } from "@/db/client";
import type { User } from "@/db/schema";
import { getUserById } from "./users";

export const SESSION_COOKIE = "ajaia_session";

const MAX_AGE_SECONDS = 60 * 60 * 24 * 30; // 30 days
const DEV_FALLBACK_SECRET = "ajaia-docs-dev-only-session-secret";
let warnedAboutFallback = false;

function hmac(userId: string, secret: string): string {
  return createHmac("sha256", secret).update(userId).digest("base64url");
}

export function signSessionToken(userId: string, secret: string): string {
  return `${userId}.${hmac(userId, secret)}`;
}

/** Returns the userId, or null if the token is malformed or tampered. */
export function verifySessionToken(token: string, secret: string): string | null {
  const parts = token.split(".");
  if (parts.length !== 2) return null;
  const [userId, signature] = parts;
  if (!userId || !signature) return null;
  // Compare the encoded strings (not decoded bytes) so non-canonical base64 is rejected too.
  const expected = Buffer.from(hmac(userId, secret));
  const actual = Buffer.from(signature);
  if (actual.length !== expected.length) return null;
  return timingSafeEqual(actual, expected) ? userId : null;
}

function getSecret(): string {
  const secret = process.env.SESSION_SECRET;
  if (secret) return secret;
  if (process.env.NODE_ENV === "production") {
    throw new Error("SESSION_SECRET must be set in production");
  }
  if (!warnedAboutFallback) {
    warnedAboutFallback = true;
    console.warn("SESSION_SECRET is not set: using an insecure development fallback secret.");
  }
  return DEV_FALLBACK_SECRET;
}

/** Reads the cookie via next/headers; null when signed out or user no longer exists. */
export async function getCurrentUser(): Promise<User | null> {
  const token = (await cookies()).get(SESSION_COOKIE)?.value;
  if (!token) return null;
  const userId = verifySessionToken(token, getSecret());
  if (!userId) return null;
  return getUserById(await getDb(), userId);
}

/** Redirects to /login when signed out. */
export async function requireUser(): Promise<User> {
  const user = await getCurrentUser();
  if (!user) redirect("/login");
  return user;
}

/** Sets / clears the session cookie (httpOnly, sameSite=lax, secure in prod). */
export async function startSession(userId: string): Promise<void> {
  (await cookies()).set(SESSION_COOKIE, signSessionToken(userId, getSecret()), {
    httpOnly: true,
    sameSite: "lax",
    secure: process.env.NODE_ENV === "production",
    path: "/",
    maxAge: MAX_AGE_SECONDS,
  });
}

export async function endSession(): Promise<void> {
  (await cookies()).delete(SESSION_COOKIE);
}
