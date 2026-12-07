import type { ShareRole } from "@/db/schema";

export function RoleBadge({ role }: { role: ShareRole }) {
  const editor = role === "editor";
  return (
    <span
      className={`inline-flex items-center rounded-full px-2 py-0.5 text-xs font-medium ring-1 ring-inset ${
        editor ? "bg-sky-50 text-sky-800 ring-sky-200" : "bg-zinc-100 text-zinc-700 ring-zinc-200"
      }`}
    >
      {editor ? "Editor" : "Viewer"}
    </span>
  );
}
