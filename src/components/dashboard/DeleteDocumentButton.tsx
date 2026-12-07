"use client";

import { useState, useTransition } from "react";
import { deleteDocumentAction } from "@/app/actions";

export function DeleteDocumentButton({ id, title }: { id: string; title: string }) {
  const [pending, startTransition] = useTransition();
  const [error, setError] = useState<string | null>(null);

  return (
    <div className="flex items-center gap-2">
      {error && (
        <span role="alert" className="text-xs text-red-700">
          {error}
        </span>
      )}
      <button
        type="button"
        disabled={pending}
        aria-label={`Delete ${title}`}
        title="Delete"
        onClick={() => {
          if (!window.confirm(`Delete "${title}"? This can't be undone.`)) return;
          setError(null);
          startTransition(async () => {
            const result = await deleteDocumentAction(id);
            if (!result.ok) setError(result.error);
          });
        }}
        className="rounded-full p-2 text-zinc-400 opacity-0 transition hover:bg-red-50 hover:text-red-700 focus:opacity-100 group-hover:opacity-100 disabled:opacity-50"
      >
        <svg viewBox="0 0 24 24" width="16" height="16" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true">
          <path d="M4 7h16M10 11v6M14 11v6M6 7l1 13h10l1-13M9 7V4h6v3" />
        </svg>
      </button>
    </div>
  );
}
