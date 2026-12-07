"use client";

import type { ReactNode } from "react";
import { useEditorState, type Editor } from "@tiptap/react";

type Item = {
  label: string;
  shortcut?: string;
  icon: ReactNode;
  run: (editor: Editor) => void;
  isActive?: (editor: Editor) => boolean;
  isDisabled?: (editor: Editor) => boolean;
};

const svg = (path: ReactNode) => (
  <svg viewBox="0 0 24 24" width="18" height="18" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true">
    {path}
  </svg>
);

const text = (t: string, className = "") => (
  <span aria-hidden="true" className={`text-[13px] leading-none ${className}`}>
    {t}
  </span>
);

const GROUPS: Item[][] = [
  [
    {
      label: "Undo",
      shortcut: "Ctrl+Z",
      icon: svg(<path d="M9 14 4 9l5-5M4 9h11a5 5 0 0 1 0 10h-3" />),
      run: (e) => e.chain().focus().undo().run(),
      isDisabled: (e) => !e.can().undo(),
    },
    {
      label: "Redo",
      shortcut: "Ctrl+Shift+Z",
      icon: svg(<path d="m15 14 5-5-5-5M20 9H9a5 5 0 0 0 0 10h3" />),
      run: (e) => e.chain().focus().redo().run(),
      isDisabled: (e) => !e.can().redo(),
    },
  ],
  [
    { label: "Paragraph", shortcut: "Ctrl+Alt+0", icon: text("Normal"), run: (e) => e.chain().focus().setParagraph().run(), isActive: (e) => e.isActive("paragraph") },
    { label: "Heading 1", shortcut: "Ctrl+Alt+1", icon: text("H1", "font-semibold"), run: (e) => e.chain().focus().toggleHeading({ level: 1 }).run(), isActive: (e) => e.isActive("heading", { level: 1 }) },
    { label: "Heading 2", shortcut: "Ctrl+Alt+2", icon: text("H2", "font-semibold"), run: (e) => e.chain().focus().toggleHeading({ level: 2 }).run(), isActive: (e) => e.isActive("heading", { level: 2 }) },
    { label: "Heading 3", shortcut: "Ctrl+Alt+3", icon: text("H3", "font-semibold"), run: (e) => e.chain().focus().toggleHeading({ level: 3 }).run(), isActive: (e) => e.isActive("heading", { level: 3 }) },
  ],
  [
    { label: "Bold", shortcut: "Ctrl+B", icon: text("B", "font-bold text-[15px]"), run: (e) => e.chain().focus().toggleBold().run(), isActive: (e) => e.isActive("bold") },
    { label: "Italic", shortcut: "Ctrl+I", icon: text("I", "italic font-serif text-[16px]"), run: (e) => e.chain().focus().toggleItalic().run(), isActive: (e) => e.isActive("italic") },
    { label: "Underline", shortcut: "Ctrl+U", icon: text("U", "underline text-[15px]"), run: (e) => e.chain().focus().toggleUnderline().run(), isActive: (e) => e.isActive("underline") },
  ],
  [
    {
      label: "Bullet list",
      shortcut: "Ctrl+Shift+8",
      icon: svg(<path d="M9 6h11M9 12h11M9 18h11M4.5 6h.01M4.5 12h.01M4.5 18h.01" strokeWidth="2.5" />),
      run: (e) => e.chain().focus().toggleBulletList().run(),
      isActive: (e) => e.isActive("bulletList"),
    },
    {
      label: "Numbered list",
      shortcut: "Ctrl+Shift+7",
      icon: svg(
        <>
          <path d="M10 6h10M10 12h10M10 18h10" />
          <path d="M4 5h1v4M4 9h2M4 14.5a1 1 0 0 1 2 .5l-2 3h2" strokeWidth="1.5" />
        </>,
      ),
      run: (e) => e.chain().focus().toggleOrderedList().run(),
      isActive: (e) => e.isActive("orderedList"),
    },
  ],
];

const ALL_ITEMS = GROUPS.flat();

/** Formatting toolbar. Active/disabled state is derived via useEditorState so it re-renders on selection changes. */
export function Toolbar({ editor }: { editor: Editor }) {
  const state = useEditorState({
    editor,
    selector: ({ editor: e }) =>
      ALL_ITEMS.map((item) => ({
        active: item.isActive?.(e) ?? false,
        disabled: item.isDisabled?.(e) ?? false,
      })),
  });

  let index = 0;
  return (
    <div
      role="toolbar"
      aria-label="Formatting"
      className="flex flex-wrap items-center gap-1 rounded-full border border-zinc-200 bg-white/95 px-3 py-1.5 shadow-sm backdrop-blur"
    >
      {GROUPS.map((group, g) => (
        <div key={g} className="flex items-center gap-0.5 border-zinc-200 pr-1 not-last:border-r not-last:mr-1">
          {group.map((item) => {
            const { active, disabled } = state[index++];
            const hint = item.shortcut ? `${item.label} (${item.shortcut}, ⌘ on Mac)` : item.label;
            return (
              <button
                key={item.label}
                type="button"
                aria-label={item.label}
                aria-pressed={item.isActive ? active : undefined}
                title={hint}
                disabled={disabled}
                // Keep the editor selection: don't let the button steal focus.
                onMouseDown={(e) => e.preventDefault()}
                onClick={() => item.run(editor)}
                className={`flex h-8 min-w-8 items-center justify-center rounded-md px-1.5 text-zinc-700 transition-colors hover:bg-zinc-100 disabled:cursor-not-allowed disabled:opacity-35 disabled:hover:bg-transparent ${
                  active ? "bg-sky-100 text-sky-800 hover:bg-sky-100" : ""
                }`}
              >
                {item.icon}
              </button>
            );
          })}
        </div>
      ))}
    </div>
  );
}
