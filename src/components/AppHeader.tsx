import Link from "next/link";
import { signOut } from "@/app/login/actions";

export function AppHeader({ email }: { email: string }) {
  return (
    <header className="sticky top-0 z-20 border-b border-zinc-200 bg-white/90 backdrop-blur">
      <div className="mx-auto flex max-w-5xl items-center justify-between gap-4 px-4 py-3 sm:px-6">
        <Link href="/" className="flex items-center gap-2.5 text-lg font-semibold tracking-tight text-zinc-900">
          <LogoMark />
          Ajaia Docs
        </Link>
        <div className="flex items-center gap-3">
          <span className="hidden max-w-[16rem] truncate text-sm text-zinc-600 sm:inline" title={email}>
            {email}
          </span>
          <form action={signOut}>
            <button
              type="submit"
              className="rounded-full border border-zinc-300 bg-white px-3.5 py-1.5 text-sm font-medium text-zinc-700 shadow-sm hover:bg-zinc-50"
            >
              Sign out
            </button>
          </form>
        </div>
      </div>
    </header>
  );
}

export function LogoMark() {
  return (
    <svg viewBox="0 0 24 24" width="28" height="28" aria-hidden="true">
      <path d="M6 2h9l5 5v13a2 2 0 0 1-2 2H6a2 2 0 0 1-2-2V4a2 2 0 0 1 2-2z" fill="#2684fc" />
      <path d="M15 2v5h5" fill="#a8cbfb" />
      <path d="M8 12h8M8 15h8M8 18h5" stroke="#fff" strokeWidth="1.5" strokeLinecap="round" />
    </svg>
  );
}
