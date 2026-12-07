// OWNER: documents agent. Signatures are the contract the UI agent codes against: do not change them.
import { and, desc, eq, sql } from "drizzle-orm";
import type { DB } from "@/db/types";
import { documents, documentShares, users, type Document, type ShareRole, type User } from "@/db/schema";
import { sanitizeDocumentHtml } from "@/lib/sanitize";
import { ForbiddenError, NotFoundError, ValidationError } from "./errors";

export type Access = "owner" | ShareRole; // "owner" | "editor" | "viewer"
export type DocumentSummary = { id: string; title: string; updatedAt: Date };
export type SharedDocumentSummary = DocumentSummary & { ownerEmail: string; ownerName: string; role: ShareRole };
export type ShareEntry = { userId: string; email: string; name: string; role: ShareRole };

export const MAX_TITLE_LENGTH = 200;
export const MAX_CONTENT_BYTES = 1_000_000;

const DEFAULT_TITLE = "Untitled document";
const UUID_RE = /^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/i;
const EMAIL_RE = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;

function checkTitle(raw: string): string {
  const title = raw.trim();
  if (!title) throw new ValidationError("Title can't be empty");
  if (title.length > MAX_TITLE_LENGTH) throw new ValidationError(`Title must be at most ${MAX_TITLE_LENGTH} characters`);
  return title;
}

function cleanContent(html: string): string {
  const content = sanitizeDocumentHtml(html);
  if (Buffer.byteLength(content, "utf8") > MAX_CONTENT_BYTES) throw new ValidationError("Document is too large");
  return content;
}

/** Loads the document and the caller's access level. NotFoundError / ForbiddenError as per the contract. */
async function loadWithAccess(db: DB, documentId: string, userId: string): Promise<{ document: Document; access: Access }> {
  if (!UUID_RE.test(documentId)) throw new NotFoundError();
  const [row] = await db
    .select({ document: documents, role: documentShares.role })
    .from(documents)
    .leftJoin(documentShares, and(eq(documentShares.documentId, documents.id), eq(documentShares.userId, userId)))
    .where(eq(documents.id, documentId))
    .limit(1);
  if (!row) throw new NotFoundError();
  if (row.document.ownerId === userId) return { document: row.document, access: "owner" };
  if (row.role) return { document: row.document, access: row.role };
  throw new ForbiddenError();
}

async function requireAccess(db: DB, documentId: string, userId: string, allowed: Access[]): Promise<Document> {
  const { document, access } = await loadWithAccess(db, documentId, userId);
  if (!allowed.includes(access)) throw new ForbiddenError();
  return document;
}

/** Find-or-create a user by email (email-only login). Kept private: users.ts is owned by another module. */
async function findOrCreateUserByEmail(db: DB, rawEmail: string): Promise<User> {
  const email = rawEmail.trim().toLowerCase();
  if (!EMAIL_RE.test(email)) throw new ValidationError("Enter a valid email address");
  const local = email.split("@")[0];
  const name = local.charAt(0).toUpperCase() + local.slice(1);
  await db.insert(users).values({ email, name }).onConflictDoNothing({ target: users.email });
  const [user] = await db.select().from(users).where(eq(users.email, email)).limit(1);
  return user;
}

/** Title defaults to "Untitled document"; content is sanitized HTML. */
export async function createDocument(db: DB, ownerId: string, input?: { title?: string; content?: string }): Promise<Document> {
  const title = input?.title?.trim() ? checkTitle(input.title) : DEFAULT_TITLE;
  const content = cleanContent(input?.content ?? "");
  const [doc] = await db.insert(documents).values({ ownerId, title, content }).returning();
  return doc;
}

/** Owned and shared-with-me lists, each newest-updated first. */
export async function listDocumentsForUser(db: DB, userId: string): Promise<{ owned: DocumentSummary[]; shared: SharedDocumentSummary[] }> {
  const owned = await db
    .select({ id: documents.id, title: documents.title, updatedAt: documents.updatedAt })
    .from(documents)
    .where(eq(documents.ownerId, userId))
    .orderBy(desc(documents.updatedAt));
  const shared = await db
    .select({
      id: documents.id,
      title: documents.title,
      updatedAt: documents.updatedAt,
      ownerEmail: users.email,
      ownerName: users.name,
      role: documentShares.role,
    })
    .from(documentShares)
    .innerJoin(documents, eq(documents.id, documentShares.documentId))
    .innerJoin(users, eq(users.id, documents.ownerId))
    .where(eq(documentShares.userId, userId))
    .orderBy(desc(documents.updatedAt));
  return { owned, shared };
}

/** NotFoundError if missing (or id is not a uuid), ForbiddenError if no access. */
export async function getDocumentForUser(db: DB, documentId: string, userId: string): Promise<{ document: Document; access: Access; owner: { email: string; name: string } }> {
  const { document, access } = await loadWithAccess(db, documentId, userId);
  const [owner] = await db.select({ email: users.email, name: users.name }).from(users).where(eq(users.id, document.ownerId)).limit(1);
  return { document, access, owner };
}

/** Owner or editor. Trims; ValidationError if empty or > MAX_TITLE_LENGTH. Bumps updatedAt. */
export async function renameDocument(db: DB, documentId: string, userId: string, title: string): Promise<Document> {
  const clean = checkTitle(title);
  await requireAccess(db, documentId, userId, ["owner", "editor"]);
  const [doc] = await db.update(documents).set({ title: clean, updatedAt: sql`now()` }).where(eq(documents.id, documentId)).returning();
  return doc;
}

/** Owner or editor. Sanitizes HTML; ValidationError if > MAX_CONTENT_BYTES. Bumps updatedAt. */
export async function updateDocumentContent(db: DB, documentId: string, userId: string, html: string): Promise<Document> {
  await requireAccess(db, documentId, userId, ["owner", "editor"]);
  const content = cleanContent(html);
  const [doc] = await db.update(documents).set({ content, updatedAt: sql`now()` }).where(eq(documents.id, documentId)).returning();
  return doc;
}

/** Owner only. */
export async function deleteDocument(db: DB, documentId: string, userId: string): Promise<void> {
  await requireAccess(db, documentId, userId, ["owner"]);
  await db.delete(documents).where(eq(documents.id, documentId));
}

/** Owner only. Email is normalized; unknown emails get an account created (email-only login). Sharing with self -> ValidationError. Re-sharing updates role. */
export async function shareDocument(db: DB, documentId: string, ownerId: string, email: string, role: ShareRole): Promise<ShareEntry> {
  const doc = await requireAccess(db, documentId, ownerId, ["owner"]);
  if (role !== "viewer" && role !== "editor") throw new ValidationError("Role must be viewer or editor");
  const target = await findOrCreateUserByEmail(db, email);
  if (target.id === doc.ownerId) throw new ValidationError("You already own this document");
  await db
    .insert(documentShares)
    .values({ documentId, userId: target.id, role })
    .onConflictDoUpdate({ target: [documentShares.documentId, documentShares.userId], set: { role } });
  return { userId: target.id, email: target.email, name: target.name, role };
}

/** Owner only. */
export async function unshareDocument(db: DB, documentId: string, ownerId: string, targetUserId: string): Promise<void> {
  await requireAccess(db, documentId, ownerId, ["owner"]);
  if (!UUID_RE.test(targetUserId)) return;
  await db.delete(documentShares).where(and(eq(documentShares.documentId, documentId), eq(documentShares.userId, targetUserId)));
}

/** Anyone with access may see the share list. */
export async function listShares(db: DB, documentId: string, userId: string): Promise<ShareEntry[]> {
  await requireAccess(db, documentId, userId, ["owner", "editor", "viewer"]);
  return db
    .select({ userId: users.id, email: users.email, name: users.name, role: documentShares.role })
    .from(documentShares)
    .innerJoin(users, eq(users.id, documentShares.userId))
    .where(eq(documentShares.documentId, documentId))
    .orderBy(documentShares.createdAt, users.email);
}
