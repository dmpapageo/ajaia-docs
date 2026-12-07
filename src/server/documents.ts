// OWNER: documents agent. Signatures are the contract the UI agent codes against: do not change them.
import type { DB } from "@/db/types";
import type { Document, ShareRole } from "@/db/schema";

export type Access = "owner" | ShareRole; // "owner" | "editor" | "viewer"
export type DocumentSummary = { id: string; title: string; updatedAt: Date };
export type SharedDocumentSummary = DocumentSummary & { ownerEmail: string; ownerName: string; role: ShareRole };
export type ShareEntry = { userId: string; email: string; name: string; role: ShareRole };

export const MAX_TITLE_LENGTH = 200;
export const MAX_CONTENT_BYTES = 1_000_000;

/** Title defaults to "Untitled document"; content is sanitized HTML. */
export async function createDocument(db: DB, ownerId: string, input?: { title?: string; content?: string }): Promise<Document> { throw new Error("not implemented"); }
/** Owned and shared-with-me lists, each newest-updated first. */
export async function listDocumentsForUser(db: DB, userId: string): Promise<{ owned: DocumentSummary[]; shared: SharedDocumentSummary[] }> { throw new Error("not implemented"); }
/** NotFoundError if missing (or id is not a uuid), ForbiddenError if no access. */
export async function getDocumentForUser(db: DB, documentId: string, userId: string): Promise<{ document: Document; access: Access; owner: { email: string; name: string } }> { throw new Error("not implemented"); }
/** Owner or editor. Trims; ValidationError if empty or > MAX_TITLE_LENGTH. Bumps updatedAt. */
export async function renameDocument(db: DB, documentId: string, userId: string, title: string): Promise<Document> { throw new Error("not implemented"); }
/** Owner or editor. Sanitizes HTML; ValidationError if > MAX_CONTENT_BYTES. Bumps updatedAt. */
export async function updateDocumentContent(db: DB, documentId: string, userId: string, html: string): Promise<Document> { throw new Error("not implemented"); }
/** Owner only. */
export async function deleteDocument(db: DB, documentId: string, userId: string): Promise<void> { throw new Error("not implemented"); }
/** Owner only. Email is normalized; unknown emails get an account created (email-only login). Sharing with self -> ValidationError. Re-sharing updates role. */
export async function shareDocument(db: DB, documentId: string, ownerId: string, email: string, role: ShareRole): Promise<ShareEntry> { throw new Error("not implemented"); }
/** Owner only. */
export async function unshareDocument(db: DB, documentId: string, ownerId: string, targetUserId: string): Promise<void> { throw new Error("not implemented"); }
/** Anyone with access may see the share list. */
export async function listShares(db: DB, documentId: string, userId: string): Promise<ShareEntry[]> { throw new Error("not implemented"); }
