import { describe, expect, it } from "vitest";
import { parseBlocks, postSchema, readingMinutes, type PostInput } from "../src/lib/blog-schema";
import { POSTS } from "../prisma/content/posts";
import { DISHES } from "../prisma/content/menu";

const base: PostInput = { title: "A", slug: "", topic: "", excerpt: "", cover: "", coverAlt: "", blocks: [], productId: null, published: false };
const text = (t: string) => ({ type: "text" as const, text: t });

describe("articles", () => {
  it("allow an unfinished draft, but not an unfinished live article", () => {
    expect(postSchema.safeParse(base).success).toBe(true);
    expect(postSchema.safeParse({ ...base, published: true }).success).toBe(false);
    expect(postSchema.safeParse({ ...base, published: true, cover: "/media/a-{w}.webp", blocks: [text("  ")] }).success).toBe(false);
    expect(postSchema.safeParse({ ...base, published: true, cover: "/media/a-{w}.webp", blocks: [text("Hello")] }).success).toBe(true);
  });
  it("refuse pictures from unsafe addresses", () => {
    for (const url of ["javascript:alert(1)", "//evil.example/a.png", "http://a.example/a.png", "data:image/png;base64,AA"]) {
      expect(postSchema.safeParse({ ...base, cover: url }).success).toBe(false);
      expect(parseBlocks([{ type: "image", url, alt: "", caption: "", tall: false }])).toEqual([]);
    }
  });
  it("skip stored blocks that no longer fit", () => {
    expect(parseBlocks([text("ok"), { type: "script", text: "x" }, null])).toEqual([text("ok")]);
    expect(parseBlocks("nope")).toEqual([]);
  });
  it("count reading time from the text", () => {
    expect(readingMinutes([])).toBe(1);
    expect(readingMinutes([text("word ".repeat(660))])).toBe(3);
  });
  it("starter articles name real dishes, and no picture is used twice", () => {
    const dishes = DISHES.map((d) => d.slug), pics = POSTS.flatMap((p) => [p.cover, ...p.body.filter((b) => typeof b !== "string")]).map((b) => b[0]);
    for (const p of POSTS) { expect(dishes).toContain(p.dish); expect(p.excerpt.length).toBeLessThanOrEqual(300); }
    expect(new Set(pics).size).toBe(pics.length);
  });
});
