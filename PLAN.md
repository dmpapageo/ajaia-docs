# Plan: Ajaia Docs (230-minute timebox)

## Product slice
- Email-only sign-in (no password, mock auth stated plainly). Seeded: alice@, bob@, carol@example.com.
- Dashboard: "My documents" and "Shared with me" (owner name and role badge), New document, Upload.
- Editor: a paper page on a gray desk, TipTap toolbar (bold, italic, underline, H1/H2/H3, bullet and numbered lists, undo/redo), inline title rename, debounced autosave with a Saving/Saved/Error indicator.
- Sharing: the owner shares by email as Editor or Viewer and can revoke access. Viewers get a read-only editor.
- Upload: .txt, .md and .docx become a new document (max 4 MB, the Vercel request limit). Supported types are stated in the UI and README.
- Persistence: Postgres (Neon on Vercel), PGlite locally. Content is stored as sanitized HTML.

## Cut on purpose
Real-time co-editing, comments, version history, real auth, attachments, images, tables.

## Phases
1. Scaffold and contracts (done: `src/db`, `src/server/*` stubs, `src/lib/import.ts` stub).
2. Parallel TDD agents, each owning its own files:
   - A, Documents and sharing service: `src/server/documents.ts` and its test.
   - B, Auth: `src/server/users.ts`, `src/server/session.ts`, `src/app/login/*` and their tests.
   - C, Import: `src/lib/import.ts`, `src/lib/sanitize.test.ts` and their tests.
   - D, UI: `src/app/page.tsx`, `src/app/docs/[id]/*`, `src/app/actions.ts`, `src/components/*`, layout and CSS.
3. Integrate: full `pnpm test`, `pnpm typecheck`, `pnpm lint`, `pnpm build`, then a browser smoke test of the flow.
4. Deploy: Vercel and Neon (the user signs in), set DATABASE_URL and SESSION_SECRET, smoke-test the live URL.
5. Docs: README, ARCHITECTURE.md, AI_WORKFLOW.md, SUBMISSION.md and VIDEO_URL.txt (the user approves the text before it is written).
6. Optional stretch if time allows: export to Markdown.
