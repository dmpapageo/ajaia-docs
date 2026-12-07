import { describe, expect, it } from "vitest";
import JSZip from "jszip";
import { convertUploadToHtml, MAX_UPLOAD_BYTES } from "./import";
import { ValidationError } from "@/server/errors";

const enc = (s: string) => new TextEncoder().encode(s);

async function buildDocx(bodyXml: string): Promise<Uint8Array> {
  const zip = new JSZip();
  zip.file(
    "[Content_Types].xml",
    `<?xml version="1.0" encoding="UTF-8" standalone="yes"?>
<Types xmlns="http://schemas.openxmlformats.org/package/2006/content-types">
  <Default Extension="rels" ContentType="application/vnd.openxmlformats-package.relationships+xml"/>
  <Default Extension="xml" ContentType="application/xml"/>
  <Override PartName="/word/document.xml" ContentType="application/vnd.openxmlformats-officedocument.wordprocessingml.document.main+xml"/>
</Types>`,
  );
  zip.file(
    "_rels/.rels",
    `<?xml version="1.0" encoding="UTF-8" standalone="yes"?>
<Relationships xmlns="http://schemas.openxmlformats.org/package/2006/relationships">
  <Relationship Id="rId1" Type="http://schemas.openxmlformats.org/officeDocument/2006/relationships/officeDocument" Target="word/document.xml"/>
</Relationships>`,
  );
  zip.file(
    "word/document.xml",
    `<?xml version="1.0" encoding="UTF-8" standalone="yes"?>
<w:document xmlns:w="http://schemas.openxmlformats.org/wordprocessingml/2006/main"><w:body>${bodyXml}</w:body></w:document>`,
  );
  return zip.generateAsync({ type: "uint8array" });
}

describe("convertUploadToHtml: .txt", () => {
  it("splits blank-line paragraphs, turns single newlines into <br> and escapes HTML", async () => {
    const { html } = await convertUploadToHtml("notes.txt", enc("\uFEFFHello <script>alert(1)</script>\nline two\n\nSecond & last"));
    expect(html).toBe("<p>Hello &lt;script&gt;alert(1)&lt;/script&gt;<br />line two</p><p>Second &amp; last</p>");
  });

  it("handles CRLF line endings", async () => {
    const { html } = await convertUploadToHtml("a.txt", enc("one\r\n\r\ntwo"));
    expect(html).toBe("<p>one</p><p>two</p>");
  });
});

describe("convertUploadToHtml: .md", () => {
  it("renders headings, lists and bold", async () => {
    const { html } = await convertUploadToHtml("readme.md", enc("# Title\n\n## Sub\n\n- one\n- **two**\n\n1. first\n"));
    expect(html).toContain("<h1>Title</h1>");
    expect(html).toContain("<h2>Sub</h2>");
    expect(html).toMatch(/<ul>\s*<li>one<\/li>\s*<li><strong>two<\/strong><\/li>\s*<\/ul>/);
    expect(html).toMatch(/<ol>\s*<li>first<\/li>\s*<\/ol>/);
  });

  it("strips raw script tags and event handlers", async () => {
    const { html } = await convertUploadToHtml("x.md", enc('Hi\n\n<script>alert(1)</script>\n\n<p onclick="x()">p</p>'));
    expect(html).not.toContain("<script");
    expect(html).not.toContain("alert(1)");
    expect(html).not.toContain("onclick");
    expect(html).toContain("<p>Hi</p>");
  });
});

describe("convertUploadToHtml: .docx", () => {
  it("converts a heading, bold, italic and underline runs", async () => {
    const bytes = await buildDocx(
      `<w:p><w:pPr><w:pStyle w:val="Heading1"/></w:pPr><w:r><w:t>My Heading</w:t></w:r></w:p>` +
        `<w:p><w:r><w:t xml:space="preserve">Plain </w:t></w:r><w:r><w:rPr><w:b/></w:rPr><w:t>bold</w:t></w:r>` +
        `<w:r><w:rPr><w:i/></w:rPr><w:t>ital</w:t></w:r><w:r><w:rPr><w:u w:val="single"/></w:rPr><w:t>under</w:t></w:r></w:p>`,
    );
    const { title, html } = await convertUploadToHtml("Report.DOCX", bytes);
    expect(title).toBe("Report");
    expect(html).toContain("<h1>My Heading</h1>");
    expect(html).toContain("<strong>bold</strong>");
    expect(html).toContain("<em>ital</em>");
    expect(html).toContain("<u>under</u>");
  });

  it("throws ValidationError for a corrupt .docx", async () => {
    await expect(convertUploadToHtml("bad.docx", enc("definitely not a zip"))).rejects.toBeInstanceOf(ValidationError);
  });
});

describe("convertUploadToHtml: validation", () => {
  it("rejects unsupported extensions and lists supported types", async () => {
    const err = await convertUploadToHtml("pic.png", enc("x")).catch((e) => e);
    expect(err).toBeInstanceOf(ValidationError);
    expect(err.message).toContain(".txt, .md, .docx");
    await expect(convertUploadToHtml("noext", enc("x"))).rejects.toBeInstanceOf(ValidationError);
  });

  it("rejects empty files", async () => {
    await expect(convertUploadToHtml("a.txt", new Uint8Array())).rejects.toBeInstanceOf(ValidationError);
  });

  it("rejects files over MAX_UPLOAD_BYTES", async () => {
    await expect(convertUploadToHtml("a.txt", new Uint8Array(MAX_UPLOAD_BYTES + 1).fill(97))).rejects.toBeInstanceOf(ValidationError);
  });

  it("accepts extensions case-insensitively", async () => {
    await expect(convertUploadToHtml("A.TXT", enc("x"))).resolves.toEqual({ title: "A", html: "<p>x</p>" });
  });
});

describe("convertUploadToHtml: title", () => {
  it("drops path and extension, trims, and caps at 200 chars", async () => {
    expect((await convertUploadToHtml("C:\\Users\\me\\  My Notes .md", enc("x"))).title).toBe("My Notes");
    expect((await convertUploadToHtml("dir/sub/file.name.txt", enc("x"))).title).toBe("file.name");
    expect((await convertUploadToHtml(`${"a".repeat(300)}.txt`, enc("x"))).title).toHaveLength(200);
  });

  it("falls back when the name is blank", async () => {
    expect((await convertUploadToHtml("   .txt", enc("x"))).title).toBe("Imported document");
  });
});
