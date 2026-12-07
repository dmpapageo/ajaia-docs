"use client";

import { useActionState, useRef, useState } from "react";
import { uploadDocumentAction } from "@/app/actions";

// Mirrors src/lib/import.ts (not imported: it pulls server-only parsers into the client bundle).
// The server action re-validates both, so this is only a fast early check.
const SUPPORTED_EXTENSIONS = [".txt", ".md", ".docx"];
const MAX_UPLOAD_BYTES = 4 * 1024 * 1024;

/** Picking a file submits it; the action converts it to a new document and redirects there. */
export function UploadForm() {
  const [state, action, pending] = useActionState(uploadDocumentAction, null);
  const [clientError, setClientError] = useState<string | null>(null);
  const formRef = useRef<HTMLFormElement>(null);
  const error = clientError ?? (state && !state.ok ? state.error : null);

  function onFileChange(e: React.ChangeEvent<HTMLInputElement>) {
    const file = e.target.files?.[0];
    setClientError(null);
    if (!file) return;
    const ext = file.name.slice(file.name.lastIndexOf(".")).toLowerCase();
    if (!SUPPORTED_EXTENSIONS.includes(ext)) {
      setClientError("Unsupported file type. Use .txt, .md or .docx.");
      e.target.value = "";
      return;
    }
    if (file.size > MAX_UPLOAD_BYTES) {
      setClientError("That file is larger than 4 MB.");
      e.target.value = "";
      return;
    }
    formRef.current?.requestSubmit();
  }

  return (
    <form ref={formRef} action={action} className="flex flex-col gap-1">
      <label
        className={`flex cursor-pointer items-center gap-2 rounded-full border border-zinc-300 bg-white px-5 py-2.5 text-sm font-medium text-zinc-700 shadow-sm transition-colors hover:bg-zinc-50 focus-within:ring-2 focus-within:ring-sky-200 ${
          pending ? "pointer-events-none opacity-60" : ""
        }`}
      >
        <svg viewBox="0 0 24 24" width="18" height="18" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true">
          <path d="M12 16V4M7 9l5-5 5 5M5 20h14" />
        </svg>
        {pending ? "Uploading…" : "Upload file"}
        <input
          type="file"
          name="file"
          accept={SUPPORTED_EXTENSIONS.join(",")}
          onChange={onFileChange}
          disabled={pending}
          className="sr-only"
          aria-describedby="upload-hint"
        />
      </label>
      <p id="upload-hint" className="text-xs text-zinc-500">
        Supported: .txt, .md, .docx (max 4 MB)
      </p>
      {error && (
        <p role="alert" className="max-w-xs text-sm text-red-700">
          {error}
        </p>
      )}
    </form>
  );
}
