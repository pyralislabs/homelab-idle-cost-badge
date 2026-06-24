import { describe, it, expect } from "vitest";
import { escapeXmlText } from "../../src/core/xml.js";

describe("escapeXmlText", () => {
  it("escapes & < > \" '", () => {
    expect(escapeXmlText("&<>'\"")).toBe("&amp;&lt;&gt;&apos;&quot;");
  });

  it("passes through safe text", () => {
    expect(escapeXmlText("hello world")).toBe("hello world");
  });

  it("escapes all together", () => {
    expect(escapeXmlText("<script>alert('xss')</script>")).toBe(
      "&lt;script&gt;alert(&apos;xss&apos;)&lt;/script&gt;",
    );
  });
});
