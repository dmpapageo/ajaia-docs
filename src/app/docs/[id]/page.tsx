import type { Metadata } from "next";
import Link from "next/link";
import { notFound } from "next/navigation";
import { Suspense } from "react";
import { getDb } from "@/db/client";
import { ForbiddenError, NotFoundError } from "@/server/errors";
import { getDocumentForUser, listShares } from "@/server/documents";
import { requireUser } from "@/server/session";
import { DocumentEditor } from "@/components/editor/DocumentEditor";
import { EditorSkeleton } from "@/components/editor/EditorSkeleton";

export const metadata: Metadata = { title: "Document · Ajaia Docs" };

type Params = Promise<{ id: string }>;

export default function DocumentPage({ params }: { params: Params }) {
  // Cookies and params are request-time data: stream them behind a Suspense boundary.
  return (
    <Suspense fallback={<EditorSkeleton />}>
      <DocumentLoader params={params} />
    </Suspense>
  );
}

async function DocumentLoader({ params }: { params: Params }) {
  const { id } = await params;
  const user = await requireUser();
  const db = await getDb();

  let loaded: Awaited<ReturnType<typeof getDocumentForUser>>;
  try {
    loaded = await getDocumentForUser(db, id, user.id);
  } catch (error) {
    if (error instanceof NotFoundError) notFound();
    if (error instanceof ForbiddenError) return <NoAccess />;
    throw error;
  }
  const shares = await listShares(db, id, user.id);
  const { document, access, owner } = loaded;

  return (
    <DocumentEditor
      key={document.id}
      documentId={document.id}
      title={document.title}
      content={document.content}
      access={access}
      owner={owner}
      shares={shares}
    />
  );
}

function NoAccess() {
  return (
    <main className="flex min-h-screen flex-1 items-center justify-center bg-desk px-4">
      <div className="paper w-full max-w-md px-8 py-10 text-center">
        <div aria-hidden="true" className="mx-auto mb-4 flex h-12 w-12 items-center justify-center rounded-full bg-amber-100 text-amber-700">
          <svg viewBox="0 0 24 24" width="22" height="22" fill="none" stroke="currentColor" strokeWidth="2">
            <rect x="5" y="11" width="14" height="10" rx="2" />
            <path d="M8 11V7a4 4 0 0 1 8 0v4" />
          </svg>
        </div>
        <h1 className="text-xl font-semibold text-zinc-900">You don&apos;t have access</h1>
        <p className="mt-2 text-sm text-zinc-600">
          This document hasn&apos;t been shared with you. Ask the owner to share it with your email address.
        </p>
        <Link href="/" className="mt-6 inline-block rounded-full bg-sky-600 px-5 py-2 text-sm font-medium text-white hover:bg-sky-700">
          Back to my documents
        </Link>
      </div>
    </main>
  );
}
