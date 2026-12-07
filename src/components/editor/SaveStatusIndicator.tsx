"use client";

import type { SaveStatus } from "../autosave";

/** "Saving…" while edits are pending or in flight, "All changes saved", or an error with a retry link. */
export function SaveStatusIndicator({ status, onRetry }: { status: SaveStatus; onRetry: () => void }) {
  if (status === "error") {
    return (
      <p role="status" aria-live="polite" className="flex items-center gap-1.5 text-sm text-red-700">
        <span aria-hidden="true" className="h-2 w-2 rounded-full bg-red-500" />
        Couldn&apos;t save:
        <button type="button" onClick={onRetry} className="font-medium underline underline-offset-2 hover:text-red-900">
          retry
        </button>
      </p>
    );
  }
  const saving = status === "saving" || status === "dirty";
  return (
    <p role="status" aria-live="polite" className="flex items-center gap-1.5 text-sm text-zinc-500">
      <span aria-hidden="true" className={`h-2 w-2 rounded-full ${saving ? "animate-pulse bg-amber-400" : "bg-emerald-500"}`} />
      {saving ? "Saving…" : "All changes saved"}
    </p>
  );
}
