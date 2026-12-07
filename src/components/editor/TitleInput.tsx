"use client";

import { useState } from "react";

type Props = {
  initialTitle: string;
  readOnly: boolean;
  /** Persists the title; resolves to the saved title or throws/returns an error message. */
  onSave: (title: string) => Promise<{ ok: true; title: string } | { ok: false; error: string }>;
};

/** Inline document title: saves on blur or Enter, Escape reverts. */
export function TitleInput({ initialTitle, readOnly, onSave }: Props) {
  const [value, setValue] = useState(initialTitle);
  const [saved, setSaved] = useState(initialTitle);
  const [error, setError] = useState<string | null>(null);

  async function commit() {
    const next = value.trim();
    if (next === saved) {
      setValue(saved);
      return;
    }
    if (!next) {
      setValue(saved);
      return;
    }
    const result = await onSave(next);
    if (result.ok) {
      setSaved(result.title);
      setValue(result.title);
      setError(null);
    } else {
      setError(result.error);
    }
  }

  return (
    <div className="min-w-0 flex-1">
      <input
        aria-label="Document title"
        value={value}
        readOnly={readOnly}
        disabled={readOnly}
        maxLength={200}
        onChange={(e) => {
          setValue(e.target.value);
          setError(null);
        }}
        onBlur={() => void commit()}
        onKeyDown={(e) => {
          if (e.key === "Enter") e.currentTarget.blur();
          if (e.key === "Escape") {
            setValue(saved);
            setError(null);
            // Blur after the revert so commit() sees no change.
            requestAnimationFrame(() => (e.target as HTMLInputElement).blur());
          }
        }}
        className="w-full truncate rounded-md border border-transparent bg-transparent px-2 py-1 text-lg font-medium text-zinc-900 outline-none transition-colors hover:border-zinc-300 focus:border-sky-500 focus:bg-white disabled:text-zinc-900 disabled:hover:border-transparent"
      />
      {error && (
        <p role="alert" className="px-2 text-xs text-red-700">
          {error}
        </p>
      )}
    </div>
  );
}
