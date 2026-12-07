export function EditorSkeleton() {
  return (
    <div className="flex min-h-screen flex-col bg-desk" aria-busy="true" aria-label="Loading document">
      <div className="h-[57px] border-b border-zinc-200 bg-white" />
      <main className="flex-1 px-3 pt-16 sm:px-6">
        <div className="paper mx-auto min-h-[1056px] w-full max-w-[816px] px-8 py-12 sm:px-[72px] sm:py-[72px]">
          <div className="h-8 w-2/3 animate-pulse rounded bg-zinc-100" />
          <div className="mt-6 space-y-3">
            {[100, 95, 98, 80].map((w) => (
              <div key={w} className="h-4 animate-pulse rounded bg-zinc-100" style={{ width: `${w}%` }} />
            ))}
          </div>
        </div>
      </main>
    </div>
  );
}
