import { Suspense } from "react";
import { getDb } from "@/db/client";
import { listDocumentsForUser } from "@/server/documents";
import { requireUser } from "@/server/session";
import { AppHeader } from "@/components/AppHeader";
import { DocumentList } from "@/components/dashboard/DocumentList";
import { NewDocumentButton } from "@/components/dashboard/NewDocumentButton";
import { UploadForm } from "@/components/dashboard/UploadForm";

export default function DashboardPage() {
  // Session cookie is request-time data: stream the dashboard behind Suspense.
  return (
    <Suspense fallback={<DashboardSkeleton />}>
      <Dashboard />
    </Suspense>
  );
}

async function Dashboard() {
  const user = await requireUser();
  const { owned, shared } = await listDocumentsForUser(await getDb(), user.id);
  const now = new Date();

  return (
    <div className="flex min-h-screen flex-col bg-desk">
      <AppHeader email={user.email} />
      <main className="mx-auto w-full max-w-5xl flex-1 px-4 py-8 sm:px-6">
        <div className="mb-8 flex flex-wrap items-start justify-between gap-4">
          <div>
            <h1 className="text-2xl font-semibold tracking-tight text-zinc-900">Hi, {user.name}</h1>
            <p className="mt-1 text-sm text-zinc-600">Write, upload and share documents.</p>
          </div>
          <div className="flex flex-wrap items-start gap-3">
            <UploadForm />
            <NewDocumentButton />
          </div>
        </div>

        <section aria-labelledby="mine" className="mb-10">
          <h2 id="mine" className="mb-3 text-sm font-semibold uppercase tracking-wide text-zinc-500">
            My documents
          </h2>
          <DocumentList kind="owned" documents={owned} now={now} />
        </section>

        <section aria-labelledby="shared">
          <h2 id="shared" className="mb-3 text-sm font-semibold uppercase tracking-wide text-zinc-500">
            Shared with me
          </h2>
          <DocumentList kind="shared" documents={shared} now={now} />
        </section>
      </main>
    </div>
  );
}

function DashboardSkeleton() {
  return (
    <div className="flex min-h-screen flex-col bg-desk" aria-busy="true" aria-label="Loading documents">
      <div className="h-[61px] border-b border-zinc-200 bg-white" />
      <main className="mx-auto w-full max-w-5xl flex-1 space-y-3 px-4 py-8 sm:px-6">
        <div className="h-8 w-48 animate-pulse rounded bg-zinc-200/70" />
        <div className="h-40 animate-pulse rounded-xl bg-white" />
      </main>
    </div>
  );
}
