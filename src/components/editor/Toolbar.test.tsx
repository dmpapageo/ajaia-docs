// @vitest-environment happy-dom
import { afterEach, describe, expect, it } from "vitest";
import { act, cleanup, fireEvent, render, screen } from "@testing-library/react";
import { Editor } from "@tiptap/react";
import { editorExtensions } from "./extensions";
import { Toolbar } from "./Toolbar";

function makeEditor(content = "<p>hello world</p>") {
  const editor = new Editor({ extensions: editorExtensions, content });
  editor.commands.selectAll();
  return editor;
}

describe("Toolbar", () => {
  let editor: Editor | undefined;
  afterEach(() => {
    cleanup();
    editor?.destroy();
  });

  it("toggles bold on the selection and reflects the active state", () => {
    editor = makeEditor();
    render(<Toolbar editor={editor} />);
    const bold = screen.getByRole("button", { name: "Bold" });
    expect(bold.getAttribute("aria-pressed")).toBe("false");

    act(() => {
      fireEvent.click(bold);
    });

    expect(editor.getHTML()).toContain("<strong>hello world</strong>");
    expect(screen.getByRole("button", { name: "Bold" }).getAttribute("aria-pressed")).toBe("true");

    act(() => {
      fireEvent.click(screen.getByRole("button", { name: "Bold" }));
    });
    expect(editor.getHTML()).not.toContain("<strong>");
  });

  it("turns the paragraph into a heading 1", () => {
    editor = makeEditor();
    render(<Toolbar editor={editor} />);
    act(() => {
      fireEvent.click(screen.getByRole("button", { name: "Heading 1" }));
    });
    // StarterKit v3 TrailingNode appends an empty paragraph after a heading.
    expect(editor.getHTML()).toContain("<h1>hello world</h1>");
  });

  it("wraps the selection in a bullet list", () => {
    editor = makeEditor();
    render(<Toolbar editor={editor} />);
    act(() => {
      fireEvent.click(screen.getByRole("button", { name: "Bullet list" }));
    });
    expect(editor.getHTML()).toContain("<ul>");
  });

  it("shows keyboard shortcuts in the button title", () => {
    editor = makeEditor();
    render(<Toolbar editor={editor} />);
    expect(screen.getByRole("button", { name: "Bold" }).getAttribute("title")).toContain("Ctrl+B");
  });
});
