import type { Metadata } from "next";
import { redirect } from "next/navigation";
import { SEED_USERS } from "@/db/seed";
import { getCurrentUser } from "@/server/session";
import { LoginForm } from "./login-form";

export const metadata: Metadata = { title: "Sign in · Ajaia Docs" };

export default async function LoginPage() {
  if (await getCurrentUser()) redirect("/");

  return (
    <main className="flex min-h-screen items-center justify-center bg-gray-100 px-4 py-12">
      <div className="w-full max-w-sm rounded-2xl bg-white p-8 shadow-lg shadow-gray-200/70 ring-1 ring-gray-200">
        <div className="mb-6 text-center">
          <h1 className="text-2xl font-semibold tracking-tight text-gray-900">Ajaia Docs</h1>
          <p className="mt-1 text-sm text-gray-500">Sign in to your documents</p>
        </div>
        <LoginForm demoUsers={SEED_USERS.map(({ email, name }) => ({ email, name }))} />
        <p className="mt-6 text-center text-xs text-gray-500">
          No password needed: this demo uses email-only sign-in.
        </p>
      </div>
    </main>
  );
}
