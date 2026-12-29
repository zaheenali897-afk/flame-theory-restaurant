import type { MetadataRoute } from "next";
import { getSiteData } from "@/lib/catalog";
import { pagePath } from "@/lib/cms/server";
import { db } from "@/lib/db";
import { siteUrl } from "@/lib/email";

export const dynamic = "force-dynamic";

export default async function sitemap(): Promise<MetadataRoute.Sitemap> {
  const [pages, data] = await Promise.all([db.page.findMany({ where: { publishedRevisionId: { not: null } }, select: { slug: true, updatedAt: true } }), getSiteData()]), u = siteUrl();
  return [...pages.map((p) => ({ url: u + pagePath(p.slug), lastModified: p.updatedAt })), ...data.categories.map((c) => ({ url: `${u}/menu/${c.slug}` })), ...data.products.map((p) => ({ url: `${u}/dish/${p.slug}` }))];
}
