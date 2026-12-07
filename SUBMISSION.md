# Submission: Ajaia Docs

- **Live app:** https://ajaia-docs-one-beta.vercel.app
- **Source code:** https://github.com/dmpapageo/ajaia-docs
- **Walkthrough video:** https://drive.google.com/file/d/1p2JS1V8EZJelY9AJ9jZPkjzXNGRLtCHb/view?usp=sharing
- **Drive folder:** https://drive.google.com/drive/folders/1oPy6vjxeCGeLYQKIQmszivBXN__Q8JK_?usp=sharing

## About the walkthrough video
The video is a silent, captioned 68-second recording of the live app. I scripted it with Playwright, so every step runs against production exactly as shown:
1. Sign in as Alice, create a document and rename it.
2. Format it: headings, bold, italic, underline and both list types.
3. Reload to show that the content persists.
4. Share it with Bob as Viewer.
5. Import `samples/meeting-notes.md` as a new document.
6. Sign in as Bob: the document is under "Shared with me", read-only.
7. Sign in as Carol, who has no access: the link is blocked.

The two documents from the recording are still in Alice's account, so you can open them directly.

## What's included
In the Drive folder:
- `SUBMISSION.md`: this file
- `README.md`: local setup, run and test instructions
- `ARCHITECTURE.md`: architecture note, priorities and tradeoffs
- `AI_WORKFLOW.md`: AI workflow note
- `VIDEO_URL.txt`: walkthrough video link
- `ajaia-docs-demo.mp4`: the walkthrough video (68 s, 0.5 MB)

In the GitHub repo: the full source code, the same four docs, `screenshots/` (dashboard, editor, share dialog, shared view) and `samples/` (a .md and a .txt file for testing the upload).

## Test logins
Email-only sign-in, no password: alice@example.com, bob@example.com, carol@example.com.
Suggested path: sign in as Alice, create and format a doc, share it with Bob as Viewer, then sign in as Bob to see it under "Shared with me" in read-only mode. Carol has no shares, so she sees how an outsider is blocked.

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

## What I'd build next with another 2-4 hours
1. Accessibility fixes found in the smoke test: accessible names on dashboard document links, `aria-readonly` on the viewer's editor, and a fully clickable upload input.
2. Client-side email validation on sign-in, so a typo gets instant feedback instead of a server round trip.
3. Export to Markdown (the optional stretch).
4. The browser smoke test as a Playwright suite running in CI.

Beyond that: real auth, real-time collaboration (Yjs), version history and comments.
