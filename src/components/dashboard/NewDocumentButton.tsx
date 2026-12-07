"use client";

import { useActionState } from "react";
import { createDocumentAction, type ActionResult } from "@/app/actions";

export function NewDocumentButton() {
  // On success the action redirects to the new document; only failures come back.
  const [state, action, pending] = useActionState<ActionResult | null>(() => createDocumentAction(), null);
  return (
    <form action={action} className="flex flex-col gap-1">
      <button
        type="submit"
        disabled={pending}
        className="flex items-center gap-2 rounded-full bg-sky-600 px-5 py-2.5 text-sm font-medium text-white shadow-sm transition-colors hover:bg-sky-700 disabled:opacity-60"
      >
        <svg viewBox="0 0 24 24" width="18" height="18" fill="none" stroke="currentColor" strokeWidth="2.25" strokeLinecap="round" aria-hidden="true">
          <path d="M12 5v14M5 12h14" />
        </svg>
        {pending ? "Creating…" : "New document"}
      </button>
      {state && !state.ok && (
        <p role="alert" className="text-sm text-red-700">
          {state.error}
        </p>
      )}
    </form>
  );
}
