// OWNER: import agent. Signature is a contract: do not change it.
import { marked } from "marked";
import mammoth from "mammoth";
import { sanitizeDocumentHtml } from "./sanitize";
import { ValidationError } from "@/server/errors";

export const SUPPORTED_EXTENSIONS = [".txt", ".md", ".docx"] as const;
export const MAX_UPLOAD_BYTES = 4 * 1024 * 1024;

type Extension = (typeof SUPPORTED_EXTENSIONS)[number];

const MAX_TITLE_LENGTH = 200;
const FALLBACK_TITLE = "Imported document";

/**
 * Turns an uploaded file into a new document's title + sanitized HTML.
 * Title = file name without extension. ValidationError for unsupported type, empty file, or > MAX_UPLOAD_BYTES.
 */
export async function convertUploadToHtml(fileName: string, bytes: Uint8Array): Promise<{ title: string; html: string }> {
  const baseName = fileName.split(/[\\/]/).pop() ?? "";
  const ext = extensionOf(baseName);
  if (!ext) throw new ValidationError(`Unsupported file type. Supported types: ${SUPPORTED_EXTENSIONS.join(", ")}`);
  if (bytes.byteLength === 0) throw new ValidationError("The file is empty");
  if (bytes.byteLength > MAX_UPLOAD_BYTES) {
    throw new ValidationError(`The file is too large (max ${MAX_UPLOAD_BYTES / (1024 * 1024)} MB)`);
  }

  const rawHtml = ext === ".txt" ? textToHtml(decode(bytes)) : ext === ".md" ? await markdownToHtml(decode(bytes)) : await docxToHtml(bytes);
  return { title: titleFrom(baseName, ext), html: sanitizeDocumentHtml(rawHtml) };
}

function extensionOf(baseName: string): Extension | undefined {
  const lower = baseName.toLowerCase();
  return SUPPORTED_EXTENSIONS.find((e) => lower.endsWith(e));
}

function titleFrom(baseName: string, ext: Extension): string {
  const title = baseName.slice(0, baseName.length - ext.length).trim().slice(0, MAX_TITLE_LENGTH).trim();
  return title || FALLBACK_TITLE;
}

function decode(bytes: Uint8Array): string {
  // TextDecoder strips a leading UTF-8 BOM by default.
  return new TextDecoder("utf-8").decode(bytes);
}

function escapeHtml(s: string): string {
  return s.replace(/&/g, "&amp;").replace(/</g, "&lt;").replace(/>/g, "&gt;").replace(/"/g, "&quot;").replace(/'/g, "&#39;");
}

function textToHtml(text: string): string {
  return text
    .replace(/\r\n?/g, "\n")
    .split(/\n\s*\n/)
    .map((p) => p.trim())
    .filter(Boolean)
    .map((p) => `<p>${p.split("\n").map(escapeHtml).join("<br />")}</p>`)
    .join("");
}

async function markdownToHtml(md: string): Promise<string> {
  return marked.parse(md, { async: true, gfm: true });
}

async function docxToHtml(bytes: Uint8Array): Promise<string> {
  try {
    const result = await mammoth.convertToHtml({ buffer: Buffer.from(bytes) }, { styleMap: ["u => u"] });
    return result.value;
  } catch {
    throw new ValidationError("Could not read this .docx file. It may be corrupt or not a Word document.");
  }
}
