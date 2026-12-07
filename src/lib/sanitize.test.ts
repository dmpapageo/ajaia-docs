import { describe, expect, it } from "vitest";
import { sanitizeDocumentHtml } from "./sanitize";

describe("sanitizeDocumentHtml", () => {
  it("keeps the formatting tags the editor produces", () => {
    const html =
      "<h1>T</h1><h2>S</h2><h3>s</h3><p><strong>b</strong> <em>i</em> <u>u</u> <s>x</s></p>" +
      "<ul><li>a</li></ul><ol><li>1</li></ol><blockquote>q</blockquote><pre><code>c</code></pre><hr />";
    expect(sanitizeDocumentHtml(html)).toBe(html);
  });

  it("strips script, iframe, style and event handlers", () => {
    const out = sanitizeDocumentHtml(
      '<p onclick="alert(1)" style="color:red">hi</p><script>alert(1)</script><iframe src="https://x.test"></iframe><style>p{}</style>',
    );
    expect(out).toBe("<p>hi</p>");
  });

  it("strips javascript: hrefs but keeps safe links", () => {
    expect(sanitizeDocumentHtml('<a href="javascript:alert(1)">x</a>')).toBe("<a>x</a>");
    expect(sanitizeDocumentHtml('<a href="https://example.com">x</a>')).toBe('<a href="https://example.com">x</a>');
  });

  it("maps b to strong and i to em", () => {
    expect(sanitizeDocumentHtml("<b>x</b><i>y</i>")).toBe("<strong>x</strong><em>y</em>");
  });
});
