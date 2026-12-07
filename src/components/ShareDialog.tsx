"use client";

import { useEffect, useRef, useState, useTransition } from "react";
import type { ShareRole } from "@/db/schema";
import type { ShareEntry } from "@/server/documents";
import { shareDocumentAction, unshareDocumentAction } from "@/app/actions";
import { RoleBadge } from "./RoleBadge";

type Props = {
  documentId: string;
  isOwner: boolean;
  owner: { name: string; email: string };
  initialShares: ShareEntry[];
  open: boolean;
  onClose: () => void;
};

/** Owner: share by email as Editor/Viewer and revoke. Everyone else: read-only list of who has access. */
export function ShareDialog({ documentId, isOwner, owner, initialShares, open, onClose }: Props) {
  const dialogRef = useRef<HTMLDialogElement>(null);
  const [shares, setShares] = useState(initialShares);
  const [email, setEmail] = useState("");
  const [role, setRole] = useState<ShareRole>("editor");
  const [error, setError] = useState<string | null>(null);
  const [pending, startTransition] = useTransition();

  useEffect(() => {
    const dialog = dialogRef.current;
    if (!dialog) return;
    if (open && !dialog.open) dialog.showModal();
    if (!open && dialog.open) dialog.close();
  }, [open]);

  function share(e: React.FormEvent) {
    e.preventDefault();
    setError(null);
    startTransition(async () => {
      const result = await shareDocumentAction(documentId, email, role);
      if (!result.ok) {
        setError(result.error);
        return;
      }
      setShares((prev) => [...prev.filter((s) => s.userId !== result.data.userId), result.data]);
      setEmail("");
    });
  }

  function remove(userId: string) {
    setError(null);
    startTransition(async () => {
      const result = await unshareDocumentAction(documentId, userId);
      if (!result.ok) {
        setError(result.error);
        return;
      }
      setShares((prev) => prev.filter((s) => s.userId !== userId));
    });
  }

  return (
    <dialog
      ref={dialogRef}
      onClose={onClose}
      onClick={(e) => {
        if (e.target === dialogRef.current) onClose(); // backdrop click
      }}
      aria-labelledby="share-title"
      className="m-auto w-full max-w-md rounded-xl border border-zinc-200 bg-white p-0 text-zinc-900 shadow-2xl backdrop:bg-zinc-900/30"
    >
      <div className="p-6">
        <div className="mb-4 flex items-start justify-between gap-4">
          <h2 id="share-title" className="text-lg font-semibold">
            {isOwner ? "Share document" : "Who has access"}
          </h2>
          <button type="button" onClick={onClose} aria-label="Close" className="rounded-md p-1 text-zinc-500 hover:bg-zinc-100 hover:text-zinc-800">
            <svg viewBox="0 0 24 24" width="18" height="18" stroke="currentColor" strokeWidth="2" fill="none" aria-hidden="true">
              <path d="M6 6l12 12M18 6 6 18" />
            </svg>
          </button>
        </div>

        {isOwner && (
          <form onSubmit={share} className="mb-5 flex flex-wrap gap-2">
            <label className="sr-only" htmlFor="share-email">
              Email address
            </label>
            <input
              id="share-email"
              type="email"
              required
              placeholder="name@example.com"
              value={email}
              onChange={(e) => setEmail(e.target.value)}
              className="min-w-0 flex-1 rounded-md border border-zinc-300 px-3 py-2 text-sm outline-none focus:border-sky-500 focus:ring-2 focus:ring-sky-100"
            />
            <label className="sr-only" htmlFor="share-role">
              Role
            </label>
            <select
              id="share-role"
              value={role}
              onChange={(e) => setRole(e.target.value as ShareRole)}
              className="rounded-md border border-zinc-300 bg-white px-2 py-2 text-sm outline-none focus:border-sky-500"
            >
              <option value="editor">Editor</option>
              <option value="viewer">Viewer</option>
            </select>
            <button
              type="submit"
              disabled={pending}
              className="rounded-md bg-sky-600 px-4 py-2 text-sm font-medium text-white shadow-sm hover:bg-sky-700 disabled:opacity-60"
            >
              Share
            </button>
          </form>
        )}

        {error && (
          <p role="alert" className="mb-4 rounded-md bg-red-50 px-3 py-2 text-sm text-red-700">
            {error}
          </p>
        )}

        <ul className="divide-y divide-zinc-100">
          <li className="flex items-center justify-between gap-3 py-2.5">
            <Person name={owner.name} email={owner.email} />
            <span className="text-xs font-medium text-zinc-500">Owner</span>
          </li>
          {shares.map((s) => (
            <li key={s.userId} className="flex items-center justify-between gap-3 py-2.5">
              <Person name={s.name} email={s.email} />
              <div className="flex items-center gap-2">
                <RoleBadge role={s.role} />
                {isOwner && (
                  <button
                    type="button"
                    disabled={pending}
                    onClick={() => remove(s.userId)}
                    aria-label={`Remove ${s.email}`}
                    className="rounded-md px-2 py-1 text-xs font-medium text-zinc-500 hover:bg-red-50 hover:text-red-700 disabled:opacity-60"
                  >
                    Remove
                  </button>
                )}
              </div>
            </li>
          ))}
        </ul>
        {shares.length === 0 && <p className="pt-2 text-sm text-zinc-500">Not shared with anyone yet.</p>}
      </div>
    </dialog>
  );
}

function Person({ name, email }: { name: string; email: string }) {
  return (
    <div className="flex min-w-0 items-center gap-3">
      <span aria-hidden="true" className="flex h-8 w-8 shrink-0 items-center justify-center rounded-full bg-sky-100 text-sm font-semibold text-sky-800">
        {name.charAt(0).toUpperCase()}
      </span>
      <div className="min-w-0">
        <p className="truncate text-sm font-medium">{name}</p>
        <p className="truncate text-xs text-zinc-500">{email}</p>
      </div>
    </div>
  );
}
