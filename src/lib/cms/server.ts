import "server-only";
import { unstable_cache } from "next/cache";
import { db } from "../db";
import type { Prisma } from "@/generated/prisma/client";
import { cleanSection, type Section } from "./schema";

export const PAGE_PATHS: Record<string, string> = { home: "/", menu: "/menu", about: "/about", story: "/story", contact: "/contact", reservations: "/reservations", reviews: "/reviews", privacy: "/privacy", terms: "/terms", refunds: "/refunds" };
export const pagePath = (slug: string) => PAGE_PATHS[slug] ?? `/p/${slug}`;

export const parseSections = (raw: unknown): Section[] => (Array.isArray(raw) ? raw.map(cleanSection).filter((s): s is Section => s !== null) : []);

export const getPublishedPage = (slug: string) =>
  unstable_cache(
    async () => {
      const page = await db.page.findUnique({ where: { slug }, include: { publishedRevision: true } });
      if (!page?.publishedRevision) return null;
      return { title: page.title, description: page.description, sections: parseSections(page.publishedRevision.sections).filter((s) => s.visible) };
    },
    ["page", "ember", slug],
    { tags: [`page:${slug}`], revalidate: 300 },
  )();

export async function getDraft(slug: string) {
  const page = await db.page.findUnique({ where: { slug }, include: { sections: { orderBy: { position: "asc" } }, publishedRevision: { select: { id: true, number: true, createdAt: true, sections: true } } } });
  if (!page) return null;
  const sections = parseSections(page.sections);
  return {
    id: page.id, slug: page.slug, title: page.title, description: page.description, system: page.system, path: pagePath(page.slug), sections,
    published: page.publishedRevision ? { number: page.publishedRevision.number, at: page.publishedRevision.createdAt.toISOString() } : null,
    dirty: JSON.stringify(sections) !== JSON.stringify(parseSections(page.publishedRevision?.sections)),
  };
}

export async function writeDraft(tx: Prisma.TransactionClient, pageId: string, sections: Section[]) {
  await tx.pageSection.deleteMany({ where: { pageId } });
  await tx.pageSection.createMany({ data: sections.map((s, position) => ({ id: s.id, pageId, type: s.type, name: s.name, position, visible: s.visible, content: s.content as Prisma.InputJsonValue, styles: s.styles, motion: s.motion })) });
  await tx.page.update({ where: { id: pageId }, data: { draftUpdatedAt: new Date() } });
}

export async function publishDraft(tx: Prisma.TransactionClient, pageId: string, authorId: string | null, label = "") {
  const rows = await tx.pageSection.findMany({ where: { pageId }, orderBy: { position: "asc" } });
  const last = await tx.pageRevision.findFirst({ where: { pageId }, orderBy: { number: "desc" }, select: { number: true } });
  const rev = await tx.pageRevision.create({ data: { pageId, authorId, label, number: (last?.number ?? 0) + 1, sections: parseSections(rows) as unknown as Prisma.InputJsonValue } });
  await tx.page.update({ where: { id: pageId }, data: { publishedRevisionId: rev.id } });
  return rev;
}
