"use server";
import { randomUUID } from "node:crypto";
import { z } from "zod";
import { db } from "@/lib/db";
import { run, UserError } from "@/lib/action";
import { requirePermission } from "@/lib/auth";
import { expire } from "@/lib/settings";
import { audit, slugify } from "@/lib/admin";
import { cleanSection, newSection, type Section } from "@/lib/cms/schema";
import { getDraft, PAGE_PATHS, parseSections, publishDraft, writeDraft } from "@/lib/cms/server";

const id = z.string().min(1).max(40);

async function load(pageId: string) {
  const page = await db.page.findUnique({ where: { id: id.parse(pageId) } });
  if (!page) throw new UserError("That page no longer exists.");
  return page;
}
const readBack = async (slug: string) => (await getDraft(slug))!;

function clean(raw: unknown): Section[] {
  const list = z.array(z.unknown()).max(60, "A page can have up to 60 sections.").parse(raw);
  const out = list.map(cleanSection);
  if (out.some((s) => !s)) throw new UserError("One of the sections could not be read, so nothing was saved.");
  // Section ids are primary keys across all pages.
  const seen = new Set<string>();
  return (out as Section[]).map((s) => (seen.has(s.id) ? { ...s, id: randomUUID() } : (seen.add(s.id), s)));
}

export async function saveDraft(pageId: string, sections: unknown) {
  return run(async () => {
    await requirePermission("content");
    const page = await load(pageId);
    await db.$transaction((tx) => writeDraft(tx, page.id, clean(sections)));
    return readBack(page.slug);
  }, "Draft saved.");
}

export async function publishPage(pageId: string, sections: unknown, label = "") {
  return run(async () => {
    const user = await requirePermission("content");
    const page = await load(pageId);
    const list = clean(sections);
    await db.$transaction(async (tx) => {
      await tx.$queryRaw`SELECT id FROM "Page" WHERE id = ${page.id} FOR UPDATE`;
      await writeDraft(tx, page.id, list);
      await publishDraft(tx, page.id, user.id, z.string().max(80).parse(label));
    });
    expire(`page:${page.slug}`);
    await audit(user.id, "page.publish", page.title);
    return readBack(page.slug);
  }, "Published. The live page is updated.");
}

/** Drops unpublished edits and goes back to what visitors see. */
export async function revertDraft(pageId: string) {
  return run(async () => {
    const user = await requirePermission("content");
    const page = await db.page.findUnique({ where: { id: id.parse(pageId) }, include: { publishedRevision: true } });
    if (!page?.publishedRevision) throw new UserError("This page has never been published, so there is nothing to go back to.");
    await db.$transaction((tx) => writeDraft(tx, page.id, parseSections(page.publishedRevision!.sections)));
    await audit(user.id, "page.revert", page.title);
    return readBack(page.slug);
  }, "Unpublished changes removed.");
}

export async function listRevisions(pageId: string) {
  return run(async () => {
    await requirePermission("content");
    const page = await load(pageId);
    const rows = await db.pageRevision.findMany({ where: { pageId: page.id }, orderBy: { number: "desc" }, take: 50, select: { id: true, number: true, label: true, createdAt: true, author: { select: { email: true, profile: { select: { name: true } } } } } });
    return rows.map((r) => ({ id: r.id, number: r.number, label: r.label, at: r.createdAt.toISOString(), by: r.author?.profile?.name ?? r.author?.email ?? "Setup", live: r.id === page.publishedRevisionId }));
  });
}

/** Loads an old version into the draft. Visitors see it only after Publish. */
export async function restoreRevision(pageId: string, revisionId: string) {
  return run(async () => {
    const user = await requirePermission("content");
    const page = await load(pageId);
    const rev = await db.pageRevision.findFirst({ where: { id: id.parse(revisionId), pageId: page.id } });
    if (!rev) throw new UserError("That version was not found.");
    await db.$transaction((tx) => writeDraft(tx, page.id, parseSections(rev.sections)));
    await audit(user.id, "page.restore", `${page.title} v${rev.number}`);
    return readBack(page.slug);
  }, "Version loaded into the draft. Publish to make it live.");
}

export async function createPage(title: string) {
  return run(async () => {
    const user = await requirePermission("content");
    const t = z.string().trim().min(1, "Enter a page title.").max(80).parse(title);
    const slug = slugify(t);
    if (!slug || slug in PAGE_PATHS || (await db.page.findUnique({ where: { slug } }))) throw new UserError("A page with that name already exists.");
    const page = await db.page.create({ data: { slug, title: t } });
    const header = newSection("pageHeader", randomUUID());
    header.content.heading = t;
    await db.$transaction((tx) => writeDraft(tx, page.id, [header]));
    await audit(user.id, "page.create", t);
    return { slug };
  }, "Page created. It is private until you publish it.");
}

export async function savePageDetails(pageId: string, title: string, description: string) {
  return run(async () => {
    await requirePermission("content");
    const page = await load(pageId);
    await db.page.update({ where: { id: page.id }, data: { title: z.string().trim().min(1, "Enter a title.").max(80).parse(title), description: z.string().trim().max(300).parse(description) } });
    expire(`page:${page.slug}`);
    return undefined;
  }, "Search details saved.");
}

export async function deletePage(pageId: string) {
  return run(async () => {
    const user = await requirePermission("content");
    const page = await load(pageId);
    if (page.system) throw new UserError("Built-in pages cannot be deleted. Hide their sections instead.");
    await db.page.delete({ where: { id: page.id } });
    expire(`page:${page.slug}`);
    await audit(user.id, "page.delete", page.title);
    return undefined;
  }, "Page deleted.");
}
