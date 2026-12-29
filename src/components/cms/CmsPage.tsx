import type { Metadata } from "next";
import { notFound } from "next/navigation";
import { getSiteData } from "@/lib/catalog";
import { getPublishedPage, pagePath } from "@/lib/cms/server";
import { PageRenderer } from "./PageRenderer";

export async function cmsMetadata(slug: string): Promise<Metadata> {
  const page = await getPublishedPage(slug);
  if (!page) return {};
  return { ...(slug !== "home" && { title: page.title }), description: page.description || undefined, alternates: { canonical: pagePath(slug) } };
}
export async function CmsPage({ slug }: { slug: string }) {
  const [page, data] = await Promise.all([getPublishedPage(slug), getSiteData()]);
  if (!page) notFound();
  return <PageRenderer sections={page.sections} data={data} />;
}
