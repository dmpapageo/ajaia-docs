// OWNER: import agent. Signature is a contract: do not change it.
export const SUPPORTED_EXTENSIONS = [".txt", ".md", ".docx"] as const;
export const MAX_UPLOAD_BYTES = 5 * 1024 * 1024;

/**
 * Turns an uploaded file into a new document's title + sanitized HTML.
 * Title = file name without extension. ValidationError for unsupported type, empty file, or > MAX_UPLOAD_BYTES.
 */
export async function convertUploadToHtml(fileName: string, bytes: Uint8Array): Promise<{ title: string; html: string }> { throw new Error("not implemented"); }
