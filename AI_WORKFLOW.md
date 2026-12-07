# AI workflow

Built with Claude Code (Claude Opus 5.5) as the main tool, inside a 230-minute timebox.

## How the work was split
1. **Plan and contracts first.** I chose the stack (Next.js + Neon on Vercel) and the auth approach (email-only with seeded users). The AI scaffolded the app, the schema and typed service stubs, so parallel work had fixed interfaces.
2. **Parallel sub-agents, one owner per file set.** Four agents ran at once: documents and sharing service, auth, file import, UI. Each owned its own files, so there were no merge conflicts.
3. **Test-first.** Service and import code was written red-green: 84 tests, run against a real embedded Postgres (PGlite) instead of mocks.
4. **Integration checks.** Tests, typecheck, lint and a production build after every merge.
5. **Browser smoke tests by an agent.** A sub-agent drove a headless browser through the full flow (sign-in, formatting, reload, share, upload, viewer read-only, outsider), locally and against the live URL.

## Where AI helped most
- Parallel implementation of independent layers.
- Catching deploy issues early, before a reviewer could hit them.

## What I changed or rejected
- **Database setup that only worked in dev.** The generated code passed every test but failed in the production build: PGlite broke when bundled, and the migration files weren't shipped to Vercel functions. Fixed by loading PGlite as an external package and adding the migrations to the output tracing.
- **A cached failed connection.** The database client cached its first init, so one cold-start network error would have broken every later request. Changed it to retry on the next request.
- **The access-denied page.** The smoke-test agent flagged the "You don't have access" page as a bug because it returns HTTP 200 instead of 403. I kept it on purpose: like Google Docs, it tells the user why, instead of showing a generic error.
- **Scaffold config.** The generated `.gitignore` excluded `.env.example` along with real secrets. I fixed the rule so the example file ships and secrets stay out.

## Where I stayed in the loop
- Stack, scope cuts and auth approach.
- Account and billing steps (Vercel login, Neon terms and setup).
- Reviewing and approving all written docs.

## How I verified it
AI-generated code is confident even when it's wrong, so the agents' own reports didn't count as evidence. Correctness came from the test suite, typecheck and lint. Reliability came from the production build and the live smoke test against Neon. UX came from screenshots of each step and from the smoke-test findings, the ones fixed and the ones listed as next steps.
