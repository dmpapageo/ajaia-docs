import Link from "next/link";
import type { DocumentSummary, SharedDocumentSummary } from "@/server/documents";
import { formatRelativeTime } from "../relative-time";
import { RoleBadge } from "../RoleBadge";
import { DeleteDocumentButton } from "./DeleteDocumentButton";

type Props =
  | { kind: "owned"; documents: DocumentSummary[]; now: Date }
  | { kind: "shared"; documents: SharedDocumentSummary[]; now: Date };

export function DocumentList(props: Props) {
  const { documents, now } = props;
  if (documents.length === 0) {
    return (
      <div className="rounded-xl border border-dashed border-zinc-300 bg-white/60 px-6 py-10 text-center">
        <p className="font-medium text-zinc-700">
          {props.kind === "owned" ? "No documents yet" : "Nothing shared with you yet"}
        </p>
        <p className="mt-1 text-sm text-zinc-500">
          {props.kind === "owned"
            ? "Create a new document or upload a .txt, .md or .docx file to get started."
            : "When someone shares a document with your email, it shows up here."}
        </p>
      </div>
    );
  }

  return (
    <ul className="divide-y divide-zinc-100 overflow-hidden rounded-xl border border-zinc-200 bg-white shadow-sm">
      {documents.map((doc) => (
        <li key={doc.id} className="group flex items-center gap-3 pr-2 transition-colors hover:bg-sky-50/50">
          <Link href={`/docs/${doc.id}`} className="flex min-w-0 flex-1 items-center gap-3 px-4 py-3">
            <FileIcon />
            <div className="min-w-0 flex-1">
              <p className="truncate font-medium text-zinc-900">{doc.title}</p>
              <p className="truncate text-xs text-zinc-500">
                {"ownerName" in doc ? <>Owned by {doc.ownerName} · </> : null}
                Edited {formatRelativeTime(new Date(doc.updatedAt), now)}
              </p>
            </div>
            {"role" in doc ? <RoleBadge role={doc.role} /> : null}
          </Link>
          {props.kind === "owned" && <DeleteDocumentButton id={doc.id} title={doc.title} />}
        </li>
      ))}
    </ul>
  );
}

function FileIcon() {
  return (
    <svg viewBox="0 0 24 24" width="22" height="22" aria-hidden="true" className="shrink-0">
      <path d="M6 2h9l5 5v13a2 2 0 0 1-2 2H6a2 2 0 0 1-2-2V4a2 2 0 0 1 2-2z" fill="#4285f4" />
      <path d="M15 2v5h5" fill="#a8cbfb" />
      <path d="M8 12h8M8 15h8M8 18h5" stroke="#fff" strokeWidth="1.5" strokeLinecap="round" />
    </svg>
  );
}
