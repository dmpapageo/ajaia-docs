"use client";

import Link from "next/link";
import { useCallback, useState } from "react";
import { EditorContent, useEditor } from "@tiptap/react";
import type { Access, ShareEntry } from "@/server/documents";
import { renameDocumentAction, saveDocumentContentAction } from "@/app/actions";
import { useAutosave } from "../autosave";
import { ShareDialog } from "../ShareDialog";
import { editorExtensions } from "./extensions";
import { SaveStatusIndicator } from "./SaveStatusIndicator";
import { TitleInput } from "./TitleInput";
import { Toolbar } from "./Toolbar";

type Props = {
  documentId: string;
  title: string;
  content: string;
  access: Access;
  owner: { name: string; email: string };
  shares: ShareEntry[];
};

export function DocumentEditor({ documentId, title, content, access, owner, shares }: Props) {
  const canEdit = access !== "viewer";
  const isOwner = access === "owner";
  const [shareOpen, setShareOpen] = useState(false);
  const [titleSaving, setTitleSaving] = useState(false);

  const saveContent = useCallback((html: string) => saveDocumentContentAction(documentId, html), [documentId]);
  const { status, schedule, retry } = useAutosave(saveContent, 800);

  const editor = useEditor({
    extensions: editorExtensions,
    content,
    editable: canEdit,
    immediatelyRender: false, // SSR: create the editor on the client only
    editorProps: {
      attributes: {
        class: "doc-content",
        "aria-label": "Document content",
        role: "textbox",
        "aria-multiline": "true",
      },
    },
    onUpdate: ({ editor: e }) => schedule(e.getHTML()),
  });

  const saveTitle = useCallback(
    async (next: string) => {
      setTitleSaving(true);
      try {
        const result = await renameDocumentAction(documentId, next);
        return result.ok ? { ok: true as const, title: result.data.title } : result;
      } catch {
        return { ok: false as const, error: "Couldn't rename the document" };
      } finally {
        setTitleSaving(false);
      }
    },
    [documentId],
  );

  return (
    <div className="flex min-h-screen flex-col bg-desk">
      <div className="sticky top-0 z-20">
        <header className="flex items-center gap-3 border-b border-zinc-200 bg-white px-4 py-2.5 shadow-[0_1px_0_rgba(0,0,0,0.02)]">
          <Link
            href="/"
            aria-label="Back to documents"
            title="Back to documents"
            className="flex h-9 w-9 shrink-0 items-center justify-center rounded-full text-zinc-600 hover:bg-zinc-100 hover:text-zinc-900"
          >
            <svg viewBox="0 0 24 24" width="20" height="20" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true">
              <path d="M15 18l-6-6 6-6" />
            </svg>
          </Link>
          <DocIcon />
          <TitleInput initialTitle={title} readOnly={!canEdit} onSave={saveTitle} />
          {canEdit && (
            <div className="hidden shrink-0 sm:block">
              <SaveStatusIndicator status={titleSaving ? "saving" : status} onRetry={() => void retry()} />
            </div>
          )}
          <button
            type="button"
            onClick={() => setShareOpen(true)}
            className={
              isOwner
                ? "flex shrink-0 items-center gap-2 rounded-full bg-sky-600 px-4 py-2 text-sm font-medium text-white shadow-sm hover:bg-sky-700"
                : "shrink-0 rounded-full border border-zinc-300 bg-white px-4 py-2 text-sm font-medium text-zinc-700 hover:bg-zinc-50"
            }
          >
            {isOwner ? (
              <>
                <svg viewBox="0 0 24 24" width="16" height="16" fill="none" stroke="currentColor" strokeWidth="2" aria-hidden="true">
                  <rect x="5" y="11" width="14" height="10" rx="2" />
                  <path d="M8 11V7a4 4 0 0 1 8 0v4" />
                </svg>
                Share
              </>
            ) : (
              "Who has access"
            )}
          </button>
        </header>
        {canEdit && editor ? (
          <div className="flex justify-center px-4 py-2">
            <Toolbar editor={editor} />
          </div>
        ) : null}
      </div>

      {!canEdit && (
        <div role="note" className="border-b border-amber-200 bg-amber-50 px-4 py-2 text-center text-sm text-amber-900">
          View only: shared by {owner.name}
        </div>
      )}
      {canEdit && (
        <div className="px-4 pt-2 text-center sm:hidden">
          <SaveStatusIndicator status={titleSaving ? "saving" : status} onRetry={() => void retry()} />
        </div>
      )}

      <main className="flex-1 px-3 pb-24 pt-4 sm:px-6">
        <article
          className="paper mx-auto min-h-[1056px] w-full max-w-[816px] px-8 py-12 sm:px-[72px] sm:py-[72px]"
          onClick={(e) => {
            if (canEdit && e.target === e.currentTarget) editor?.commands.focus("end");
          }}
        >
          {editor ? (
            <EditorContent editor={editor} />
          ) : (
            // Pre-hydration preview of the stored (already sanitized) HTML.
            <div className="doc-content" dangerouslySetInnerHTML={{ __html: content }} />
          )}
        </article>
      </main>

      <ShareDialog
        documentId={documentId}
        isOwner={isOwner}
        owner={owner}
        initialShares={shares}
        open={shareOpen}
        onClose={() => setShareOpen(false)}
      />
    </div>
  );
}

function DocIcon() {
  return (
    <svg viewBox="0 0 24 24" width="28" height="28" aria-hidden="true" className="hidden shrink-0 sm:block">
      <path d="M6 2h9l5 5v13a2 2 0 0 1-2 2H6a2 2 0 0 1-2-2V4a2 2 0 0 1 2-2z" fill="#2684fc" />
      <path d="M15 2v5h5" fill="#a8cbfb" />
      <path d="M8 12h8M8 15h8M8 18h5" stroke="#fff" strokeWidth="1.5" strokeLinecap="round" />
    </svg>
  );
}
