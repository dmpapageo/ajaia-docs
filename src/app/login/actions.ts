"use server";

import { redirect } from "next/navigation";
import { getDb } from "@/db/client";
import { ValidationError } from "@/server/errors";
import { endSession, startSession } from "@/server/session";
import { findOrCreateUserByEmail } from "@/server/users";

export type SignInState = { error: string | null; email: string };

/** Email-only mock sign-in: finds or creates the user, sets the session cookie, redirects to "/". */
export async function signIn(_prevState: SignInState, formData: FormData): Promise<SignInState> {
  const email = String(formData.get("email") ?? "");
  try {
    const user = await findOrCreateUserByEmail(await getDb(), email);
    await startSession(user.id);
  } catch (err) {
    if (err instanceof ValidationError) return { error: err.message, email };
    console.error("Sign-in failed", err);
    return { error: "Something went wrong signing in. Please try again.", email };
  }
  redirect("/");
}

export async function signOut(): Promise<void> {
  await endSession();
  redirect("/login");
}
