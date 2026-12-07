# Ajaia Docs (take-home assessment, timeboxed)

Lightweight collaborative document editor. Next.js 16 (App Router; read `node_modules/next/dist/docs/` before using Next APIs, `middleware` may now be `proxy`), TipTap editor, Drizzle ORM on Postgres (Neon in prod via DATABASE_URL, PGlite locally and in tests).

- Plan: `PLAN.md`. Contracts: `src/server/*.ts`, `src/lib/import.ts`: signatures are fixed.
- Services take `db: DB` as first arg; tests use `createTestDb()` from `src/db/test-db.ts` (in-memory PGlite, migrations applied).
- TDD: write the failing vitest first, then implement. `pnpm test`, `pnpm typecheck`, `pnpm lint` must pass.
- Schema change: edit `src/db/schema.ts`, then `pnpm db:generate`.
- Document content is sanitized HTML (`src/lib/sanitize.ts`).
- Users: email-only login, seeded alice/bob/carol@example.com.
