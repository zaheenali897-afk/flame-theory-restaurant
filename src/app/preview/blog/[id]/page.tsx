import { notFound } from "next/navigation";
import { ArticleView } from "@/components/blog/ArticleView";
import { requireStaffPage } from "@/lib/auth";
import { toArticle } from "@/lib/blog";
import { db } from "@/lib/db";
import { getSettings } from "@/lib/settings";
export const metadata = { title: "Preview", robots: { index: false } };
/** The saved article, published or not, for staff who can edit content. */
export default async function PostPreview({ params }: { params: Promise<{ id: string }> }) {
  await requireStaffPage("content");
  const [p, { hours }] = await Promise.all([db.post.findUnique({ where: { id: (await params).id } }), getSettings()]);
  if (!p) notFound();
  return <main><ArticleView a={toArticle(p)} timeZone={hours.timezone} /></main>;
}
