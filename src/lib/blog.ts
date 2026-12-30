import "server-only";
import { unstable_cache } from "next/cache";
import { parseBlocks, readingMinutes } from "./blog-schema";
import { db } from "./db";

/** Published articles, newest first, without their text. */
export const getPosts = unstable_cache(
  async () => {
    const rows = await db.post.findMany({ where: { published: true }, orderBy: [{ publishedAt: "desc" }, { id: "asc" }] });
    return rows.map((p) => ({ slug: p.slug, title: p.title, topic: p.topic, excerpt: p.excerpt, cover: p.cover, coverAlt: p.coverAlt, minutes: readingMinutes(parseBlocks(p.blocks)), publishedAt: (p.publishedAt ?? p.createdAt).toISOString(), updatedAt: p.updatedAt.toISOString() }));
  },
  ["posts"],
  { tags: ["blog"], revalidate: 300 },
);
export type PostCard = Awaited<ReturnType<typeof getPosts>>[number];

export const getPost = (slug: string) =>
  unstable_cache(
    async () => {
      const p = await db.post.findFirst({ where: { slug, published: true } });
      return p && toArticle(p);
    },
    ["post", slug],
    { tags: ["blog"], revalidate: 300 },
  )();

type Row = NonNullable<Awaited<ReturnType<typeof db.post.findFirst>>>;
export function toArticle(p: Row) {
  const blocks = parseBlocks(p.blocks);
  return { slug: p.slug, title: p.title, topic: p.topic, excerpt: p.excerpt, cover: p.cover, coverAlt: p.coverAlt, blocks, minutes: readingMinutes(blocks), productId: p.productId, publishedAt: (p.publishedAt ?? p.createdAt).toISOString(), updatedAt: p.updatedAt.toISOString() };
}
export type Article = ReturnType<typeof toArticle>;
