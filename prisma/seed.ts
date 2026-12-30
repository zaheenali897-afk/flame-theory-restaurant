/**
 * Starter content: menu, pages and media records. Safe to run again: it only fills an empty database,
 * and it never creates customers, orders, reservations or reviews.
 */
import "dotenv/config";
import { existsSync, statSync } from "node:fs";
import { PrismaPg } from "@prisma/adapter-pg";
import sharp from "sharp";
import { PrismaClient, type Prisma } from "../src/generated/prisma/client";
import { cleanSection } from "../src/lib/cms/schema";
import { CATEGORIES, DISHES } from "./content/menu";
import { PAGES } from "./content/pages";
import { POSTS, type StarterPost } from "./content/posts";
import { postSchema } from "../src/lib/blog-schema";

const db = new PrismaClient({ adapter: new PrismaPg({ connectionString: process.env.DIRECT_URL ?? process.env.DATABASE_URL }) });
const template = (name: string) => `/media/${name}-{w}.webp`;

const SCENES: Record<string, string> = { "scene-heat": "Four photographs of tomatoes: raw, roasted, blistered and charred on the grill", "scene-embers": "Glowing charcoal embers", "scene-table": "A tray of grilled skewers being shared, with a bowl of salad beside it", "scene-layers": "Melted cheese being poured over a burger on the grill plate", "scene-grill": "Spiced chicken cooking over glowing coals", "scene-tomatoes": "A tray of roasted tomatoes" };

async function media(name: string, label: string, alt: string, folder: string) {
  const files = [480, 960, 1600].map((w) => `public/media/${name}-${w}.webp`);
  if (!files.every(existsSync)) throw new Error(`Missing image: public/media/${name}-*.webp`);
  const { width = 0, height = 0 } = await sharp(files[2]).metadata();
  return { url: template(name), storage: "static", name: label, alt, folder, width, height, bytes: files.reduce((n, f) => n + statSync(f).size, 0) };
}

const pictures = (p: StarterPost) => [p.cover, ...p.body.filter((b) => typeof b !== "string")];
const postRow = (p: StarterPost) => ({
  slug: p.slug, title: p.title, topic: p.topic, excerpt: p.excerpt, cover: template(p.cover[0]), coverAlt: p.cover[1], published: true, publishedAt: new Date(p.at),
  blocks: postSchema.shape.blocks.parse(p.body.map((b) => (typeof b === "string" ? { type: "text", text: b } : { type: "image", url: template(b[0]), alt: b[1], caption: b[2] ?? "", tall: b[3] ?? false }))),
});

async function main() {
  if ((await db.page.count()) || (await db.category.count())) return console.log("Content already exists, so nothing was changed.");
  const library = await Promise.all([
    ...DISHES.flatMap((d) => [media(d.slug, d.name, d.alt, "Dishes"), media(`${d.slug}-b`, `${d.name}, close up`, d.altDetail, "Dishes")]),
    ...Object.entries(SCENES).map(([k, alt]) => media(k, alt, alt, "Scenes")),
    ...POSTS.flatMap(pictures).map(([name, alt]) => media(name, alt, alt.slice(0, 200), "Blog")),
  ]);
  await db.$transaction(async (tx) => {
    await tx.media.createMany({ data: library });
    for (const [position, c] of CATEGORIES.entries()) await tx.category.create({ data: { ...c, image: template(c.image), position } });
    const cats = new Map((await tx.category.findMany()).map((c) => [c.slug, c.id]));
    for (const [i, { cat, alt, altDetail, groups = [], ...d }] of DISHES.entries()) {
      await tx.product.create({ data: {
        ...d, categoryId: cats.get(cat)!, position: i,
        images: { create: [{ url: template(d.slug), alt, position: 0 }, { url: template(`${d.slug}-b`), alt: altDetail, position: 1 }] },
        optionGroups: { create: groups.map((g, position) => ({ name: g.name, kind: g.kind, minSelect: g.min, maxSelect: g.max, position, choices: { create: g.choices.map(([name, priceDelta = 0, isDefault = false], position) => ({ name, priceDelta, isDefault, position })) } })) },
      } });
    }
    for (const p of POSTS) await tx.post.create({ data: { ...postRow(p), product: { connect: { slug: p.dish } } } });
    for (const p of PAGES) {
      const sections = p.sections.map((s, i) => { const c = cleanSection({ ...s, id: `${p.slug}-${i + 1}` }); if (!c) throw new Error(`Bad section ${p.slug} ${i}`); return c; });
      const page = await tx.page.create({ data: { slug: p.slug, title: p.title, description: p.description, system: true, sections: { create: sections.map((s, position) => ({ ...s, content: s.content as Prisma.InputJsonValue, position })) } } });
      const rev = await tx.pageRevision.create({ data: { pageId: page.id, number: 1, label: "First version", sections: sections as unknown as Prisma.InputJsonValue } });
      await tx.page.update({ where: { id: page.id }, data: { publishedRevisionId: rev.id } });
    }
  }, { timeout: 60000 });
  console.log(`Added ${CATEGORIES.length} categories, ${DISHES.length} dishes, ${PAGES.length} pages, ${POSTS.length} articles and ${library.length} images.`);
}
main().catch((e) => { console.error(e); process.exitCode = 1; }).finally(() => db.$disconnect());
