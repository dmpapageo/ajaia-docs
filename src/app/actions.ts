"use server";

import { revalidatePath } from "next/cache";
import { redirect, unstable_rethrow } from "next/navigation";
import { getDb } from "@/db/client";
import type { ShareRole } from "@/db/schema";
import { AppError, ValidationError } from "@/server/errors";
import { requireUser } from "@/server/session";
import {
  createDocument,
  deleteDocument,
  renameDocument,
  shareDocument,
  unshareDocument,
  updateDocumentContent,
  type ShareEntry,
} from "@/server/documents";
import { convertUploadToHtml } from "@/lib/import";

export type ActionResult<T = undefined> = { ok: true; data: T } | { ok: false; error: string };

/** Maps domain errors to a user-facing message; anything else is logged, never leaked. */
async function attempt<T>(fn: () => Promise<T>): Promise<ActionResult<T>> {
  try {
    return { ok: true, data: await fn() };
  } catch (error) {
    unstable_rethrow(error); // let redirect()/notFound() through
    if (error instanceof AppError) return { ok: false, error: error.message };
    console.error("[action] unexpected error", error);
    return { ok: false, error: "Something went wrong" };
  }
}

export async function createDocumentAction(): Promise<ActionResult> {
  const user = await requireUser();
  const result = await attempt(async () => (await createDocument(await getDb(), user.id)).id);
  if (!result.ok) return result;
  revalidatePath("/");
  redirect(`/docs/${result.data}`);
}

export async function renameDocumentAction(id: string, title: string): Promise<ActionResult<{ title: string }>> {
  const user = await requireUser();
  const result = await attempt(async () => {
    const doc = await renameDocument(await getDb(), id, user.id, title);
    return { title: doc.title };
  });
  if (result.ok) revalidatePath("/");
  return result;
}

export async function saveDocumentContentAction(id: string, html: string): Promise<ActionResult> {
  const user = await requireUser();
  return attempt(async () => {
    await updateDocumentContent(await getDb(), id, user.id, html);
    return undefined;
  });
}

export async function deleteDocumentAction(id: string): Promise<ActionResult> {
  const user = await requireUser();
  const result = await attempt(async () => {
    await deleteDocument(await getDb(), id, user.id);
    return undefined;
  });
  if (result.ok) revalidatePath("/");
  return result;
}

export async function shareDocumentAction(id: string, email: string, role: ShareRole): Promise<ActionResult<ShareEntry>> {
  const user = await requireUser();
  return attempt(async () => {
    if (role !== "editor" && role !== "viewer") throw new ValidationError("Choose Editor or Viewer");
    return shareDocument(await getDb(), id, user.id, email, role);
  });
}

export async function unshareDocumentAction(id: string, userId: string): Promise<ActionResult> {
  const user = await requireUser();
  return attempt(async () => {
    await unshareDocument(await getDb(), id, user.id, userId);
    return undefined;
  });
}

export async function uploadDocumentAction(
  _prevState: ActionResult | null,
  formData: FormData,
): Promise<ActionResult | null> {
  const user = await requireUser();
  const result = await attempt(async () => {
    const file = formData.get("file");
    if (!(file instanceof File) || file.size === 0) throw new ValidationError("Choose a file to upload");
    const { title, html } = await convertUploadToHtml(file.name, new Uint8Array(await file.arrayBuffer()));
    const doc = await createDocument(await getDb(), user.id, { title, content: html });
    return doc.id;
  });
  if (!result.ok) return result;
  revalidatePath("/");
  redirect(`/docs/${result.data}`);
}
