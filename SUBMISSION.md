# Submission: Ajaia Docs

**Live app:** https://ajaia-docs-one-beta.vercel.app
**Video:** see VIDEO_URL.txt

## Test logins
Email-only sign-in, no password: alice@example.com, bob@example.com, carol@example.com.
Suggested path: sign in as Alice, create and format a doc, share it with Bob as Viewer, then sign in as Bob to see it under "Shared with me" in read-only mode.

## What works
- Create, rename, edit, autosave and reopen documents.
- Rich text: bold, italic, underline, headings H1 to H3, bulleted and numbered lists, undo and redo.
- Upload .txt, .md or .docx (max 4 MB) to create a document. Formatting from .md and .docx is kept.
- Sharing by email as Editor or Viewer, and revoking it. Owned and shared documents are listed separately. Viewers are read-only.
- Persistence in Postgres (Neon).
- Validation and error handling: invalid email, empty or overlong titles, empty, oversized or unsupported uploads, unauthorized access, and save failures shown in the UI.
- 84 automated tests, plus typecheck and lint, all passing.

## What's incomplete or simplified
- Mock authentication (email only, no password or verification).
- No real-time co-editing: last write wins.
- No comments, version history, images or tables.
- Sharing works with any email and creates that app user. No invite emails are sent.

## What I'd do next
1. Real auth (magic link or OAuth).
2. Real-time collaboration (Yjs and the TipTap collaboration extension).
3. Version history and comments.
4. Export to Markdown and .docx.
5. End-to-end tests in CI (Playwright).

## Docs
README.md (setup), ARCHITECTURE.md, AI_WORKFLOW.md.
