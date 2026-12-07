"use client";

import { useActionState } from "react";
import { signIn, type SignInState } from "./actions";

type DemoUser = { email: string; name: string };

const initialState: SignInState = { error: null, email: "" };

export function LoginForm({ demoUsers }: { demoUsers: readonly DemoUser[] }) {
  const [state, formAction, pending] = useActionState(signIn, initialState);

  return (
    <div className="space-y-6">
      <form action={formAction} className="space-y-3" noValidate>
        <label htmlFor="email" className="block text-sm font-medium text-gray-700">
          Email
        </label>
        <input
          id="email"
          name="email"
          type="email"
          autoComplete="email"
          autoFocus
          required
          defaultValue={state.email}
          placeholder="you@example.com"
          aria-invalid={state.error ? true : undefined}
          aria-describedby={state.error ? "email-error" : undefined}
          className="block w-full rounded-lg border border-gray-300 px-3 py-2 text-gray-900 shadow-sm placeholder:text-gray-400 focus:border-blue-500 focus:outline-none focus:ring-2 focus:ring-blue-500/30 aria-[invalid=true]:border-red-400"
        />
        {state.error && (
          <p id="email-error" role="alert" className="text-sm text-red-600">
            {state.error}
          </p>
        )}
        <button
          type="submit"
          disabled={pending}
          className="w-full rounded-lg bg-blue-600 px-4 py-2 font-medium text-white shadow-sm transition hover:bg-blue-700 focus:outline-none focus:ring-2 focus:ring-blue-500/50 disabled:cursor-not-allowed disabled:opacity-60"
        >
          {pending ? "Signing in..." : "Continue"}
        </button>
      </form>

      <div className="border-t border-gray-100 pt-5">
        <h2 className="text-xs font-semibold uppercase tracking-wide text-gray-500">Demo accounts</h2>
        <ul className="mt-3 space-y-2">
          {demoUsers.map((u) => (
            <li key={u.email}>
              <form action={formAction}>
                <input type="hidden" name="email" value={u.email} />
                <button
                  type="submit"
                  disabled={pending}
                  className="flex w-full items-center justify-between rounded-lg border border-gray-200 px-3 py-2 text-left transition hover:border-blue-300 hover:bg-blue-50 focus:outline-none focus:ring-2 focus:ring-blue-500/40 disabled:cursor-not-allowed disabled:opacity-60"
                >
                  <span className="font-medium text-gray-800">{u.name}</span>
                  <span className="text-sm text-gray-500">{u.email}</span>
                </button>
              </form>
            </li>
          ))}
        </ul>
      </div>
    </div>
  );
}
