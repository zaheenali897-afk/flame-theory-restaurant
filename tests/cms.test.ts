import { describe, expect, it } from "vitest";
import { cleanSection, newSection, sectionCss, SECTIONS, type SectionType } from "@/lib/cms/schema";

describe("page sections", () => {
  it.each(Object.keys(SECTIONS))("%s survives a save and reload unchanged", (t) => { const s = newSection(t as SectionType, "abc"); expect(cleanSection(JSON.parse(JSON.stringify(s)))).toEqual(s); });
  it("rejects unknown types", () => { expect(cleanSection({ id: "a", type: "script" })).toBeNull(); expect(cleanSection({ id: "a", type: "constructor" })).toBeNull(); expect(cleanSection(null)).toBeNull(); });
  it("drops script links and unknown fields", () => { const j = JSON.stringify(cleanSection({ ...newSection("split", "a"), content: { title: "T", evil: "<script>", button: { label: "x", href: "javascript:alert(1)" }, image: "javascript:alert(1)" } })); expect(j).not.toContain("javascript:"); expect(j).not.toContain("evil"); });
  it("never lets a style value escape its rule", () => {
    const bad = "red;}</style><script>alert(1)</script>", s = cleanSection({ ...newSection("split", "a"), id: "a\"]{}", styles: { base: { bg: bad, text: bad, padTop: "1px;}body{display:none" as unknown as number, headingFont: bad, bgImage: `/x.webp");}</style>` } } });
    const css = s ? sectionCss(s) : ""; expect(css).not.toMatch(/<\/style|script|display:none/);
  });
});
