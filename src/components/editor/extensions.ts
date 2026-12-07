import StarterKit from "@tiptap/starter-kit";

/**
 * StarterKit v3 already bundles Underline, Link and UndoRedo, so nothing is
 * registered twice. Headings are limited to what the toolbar and sanitizer allow.
 */
export const editorExtensions = [
  StarterKit.configure({
    heading: { levels: [1, 2, 3] },
    link: { openOnClick: false, autolink: true },
  }),
];
