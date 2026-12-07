# Ajaia Docs

A lightweight collaborative document editor: create, format, share and import documents.

**Live:** https://ajaia-docs-one-beta.vercel.app

## Test logins
Sign-in is email-only (mock auth, no password). Use any of the seeded users:
- alice@example.com
- bob@example.com
- carol@example.com

Any other valid email also works and creates a new user.

## Features
- Rich text: bold, italic, underline, headings H1 to H3, bulleted and numbered lists, undo and redo.
- Rename inline, autosave with a Saving / Saved / Error indicator, reopen from the dashboard.
- Upload a file to create a document. **Supported: .txt, .md, .docx, max 4 MB.**
- Sharing: the owner grants Editor or Viewer access by email and can revoke it. The dashboard separates "My documents" from "Shared with me".
- Viewers get a read-only editor. Opening a document you have no access to shows "You don't have access" (the same behavior as Google Docs).

## Run locally
Requires Node 20+ and pnpm.

```bash
pnpm install
pnpm dev
```

Open http://localhost:3000. With no `DATABASE_URL`, the app uses an embedded PGlite database in `./.pglite`. Migrations and seed users run automatically on the first request.

Environment variables (see `.env.example`):
- `SESSION_SECRET`: required in production, signs the session cookie.
- `DATABASE_URL`: Postgres connection string (Neon on Vercel). Optional locally.

## Checks
```bash
pnpm test        # 84 tests (Vitest)
pnpm typecheck
pnpm lint
```

## Docs
- [ARCHITECTURE.md](ARCHITECTURE.md): stack, data model, key decisions
- [AI_WORKFLOW.md](AI_WORKFLOW.md): how AI tools were used
- [SUBMISSION.md](SUBMISSION.md): what works, what's incomplete, what's next
- `samples/`: example .md and .txt files for trying the upload
