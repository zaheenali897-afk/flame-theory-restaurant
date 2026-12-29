import { notFound } from "next/navigation";
import { Editor } from "@/components/editor/Editor";
import { requireStaffPage } from "@/lib/auth";
import { getSiteData } from "@/lib/catalog";
import { getDraft } from "@/lib/cms/server";
import { db } from "@/lib/db";
export const metadata = { title: "Page editor", robots: { index: false } };
export default async function EditorPage({ params }: { params: Promise<{ slug: string }> }) {
  await requireStaffPage("content");
  const { slug } = await params;
  const [draft, pages, data] = await Promise.all([getDraft(slug), db.page.findMany({ orderBy: [{ system: "desc" }, { createdAt: "asc" }], select: { slug: true, title: true } }), getSiteData()]);
  if (!draft) notFound();
  return <Editor key={slug} draft={draft} pages={pages} products={data.products.map(({ id, name }) => ({ id, name }))} brand={Object.values(data.settings.brand.theme)} />;
}
