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
- Catching deploy issues early: the browser smoke test found that PGlite broke inside the production bundle. Fixed by loading it as an external package.

## Where I stayed in the loop
- Stack, scope cuts and auth approach.
- Account and billing steps (Vercel login, Neon terms and setup).
- Reviewing and approving all written docs.

## What I'd watch for
AI-generated code is confident even when it's wrong. The tests and the real-browser smoke test, not the agents' own reports, were the evidence that a feature worked.
