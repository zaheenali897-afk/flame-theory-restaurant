import { notFound } from "next/navigation";
import { PostEditor } from "@/components/admin/PostEditor";
import { Head } from "@/components/admin/ui";
import { requireStaffPage } from "@/lib/auth";
import { parseBlocks, type PostInput } from "@/lib/blog-schema";
import { db } from "@/lib/db";
export const metadata = { title: "Article" };
export default async function EditPost({ params }: { params: Promise<{ id: string }> }) {
  await requireStaffPage("content");
  const { id } = await params;
  const [p, dishes, topics] = await Promise.all([id === "new" ? null : db.post.findUnique({ where: { id } }), db.product.findMany({ orderBy: { name: "asc" }, select: { id: true, name: true } }), db.post.findMany({ distinct: ["topic"], where: { topic: { not: "" } }, select: { topic: true } })]);
  if (id !== "new" && !p) notFound();
  const initial: PostInput = p ? { id: p.id, title: p.title, slug: p.slug, topic: p.topic, excerpt: p.excerpt, cover: p.cover, coverAlt: p.coverAlt, blocks: parseBlocks(p.blocks), productId: p.productId, published: p.published } : { title: "", slug: "", topic: "", excerpt: "", cover: "", coverAlt: "", blocks: [{ type: "text", text: "" }], productId: null, published: false };
  return <><Head title={p?.title ?? "New article"} back={{ href: "/admin/blog", label: "All articles" }}>{p && <a className="btn btn-line btn-sm" href={p.published ? `/blog/${p.slug}` : `/preview/blog/${p.id}`} target="_blank">{p.published ? "View on website" : "Preview draft"}</a>}</Head><PostEditor key={id} initial={initial} dishes={dishes} topics={topics.map((t) => t.topic)} /></>;
}
