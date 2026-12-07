# Architecture

## Stack
- **Next.js 16 (App Router)** on Vercel: server components for pages, server actions for every mutation. One deployable, no separate API.
- **TipTap** editor (ProseMirror) with StarterKit and Underline.
- **Postgres via Drizzle ORM**: Neon (HTTP driver) in production, PGlite (embedded Postgres) locally. Local setup needs no database install, and both run the same SQL migrations.
- **Tailwind 4** for styling: a paper page on a gray desk.

## Layers
- `src/server/`: the domain. `documents.ts` (CRUD, sharing, access rules), `users.ts`, `session.ts`. Plain functions that take a `db`, so tests run against a real in-memory PGlite.
- `src/app/actions.ts`: thin server actions. They read the session, call the service and map `AppError`s to `{ ok: false, error }`.
- `src/components/`: dashboard, editor, share dialog.
- `src/lib/import.ts`: file to HTML (`.txt` paragraphs, `.md` via marked, `.docx` via mammoth), then sanitized.

## Data model
- `users` (id, email unique, name)
- `documents` (id, owner_id, title, content HTML, timestamps)
- `document_shares` (document_id, user_id, role `editor|viewer`, unique per pair)

Access is computed per request: owner, then share role, then none.
- Owner: everything.
- Editor: read, rename, edit.
- Viewer: read.
- Only the owner can share, unshare or delete.

## Key decisions
- **Content stored as sanitized HTML.** TipTap round-trips HTML cleanly, imports produce HTML, and sanitizing on every write (a sanitize-html allowlist) means stored content is always safe to render.
- **Mock auth, signed cookie.** Email-only sign-in with an HMAC-signed session cookie. Real auth was out of scope for the timebox. The seam is `session.ts`.
- **Autosave, last write wins.** Saves are debounced (800 ms), one in flight at a time, with a status indicator. No real-time co-editing or conflict resolution.
- **4 MB upload cap.** Vercel rejects request bodies over 4.5 MB.
- **Migrations at runtime.** The first request runs Drizzle migrations and an idempotent seed, so a deploy is one command.
