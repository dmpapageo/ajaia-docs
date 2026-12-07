import Link from "next/link";

export default function DocumentNotFound() {
  return (
    <main className="flex min-h-screen flex-1 items-center justify-center bg-desk px-4">
      <div className="paper w-full max-w-md px-8 py-10 text-center">
        <h1 className="text-xl font-semibold text-zinc-900">Document not found</h1>
        <p className="mt-2 text-sm text-zinc-600">It may have been deleted, or the link is wrong.</p>
        <Link href="/" className="mt-6 inline-block rounded-full bg-sky-600 px-5 py-2 text-sm font-medium text-white hover:bg-sky-700">
          Back to my documents
        </Link>
      </div>
    </main>
  );
}
