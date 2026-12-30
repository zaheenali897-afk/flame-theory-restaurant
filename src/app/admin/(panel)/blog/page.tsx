import Link from "next/link";
import { Empty, Head, one, Pill, Search, when, type Query } from "@/components/admin/ui";
import { Img } from "@/components/site/Img";
import { requireStaffPage } from "@/lib/auth";
import { db } from "@/lib/db";
import { getSettings } from "@/lib/settings";
export const metadata = { title: "Blog" };
export default async function Posts({ searchParams }: Query) {
  await requireStaffPage("content");
  const q = one((await searchParams).q);
  const [rows, { hours }] = await Promise.all([db.post.findMany({ where: q ? { title: { contains: q, mode: "insensitive" } } : {}, orderBy: [{ publishedAt: { sort: "desc", nulls: "first" } }, { createdAt: "desc" }], select: { id: true, title: true, topic: true, cover: true, published: true, publishedAt: true, updatedAt: true } }), getSettings()]);
  return (
    <>
      <Head title="Blog"><Link href="/admin/blog/new" className="btn btn-sm">New article</Link></Head><Search q={q} label="Search articles" />
      {rows.length ? <div className="overflow-x-auto"><table className="table"><thead><tr><th className="w-24"><span className="sr-only">Picture</span></th><th>Article</th><th>Topic</th><th>Status</th><th>First published</th><th>Last edited</th></tr></thead><tbody>{rows.map((p) => <tr key={p.id}><td><Img url={p.cover} alt="" sizes="5rem" className="h-12 w-20 object-cover" /></td><td><Link href={`/admin/blog/${p.id}`} className="link text-lg font-bold">{p.title}</Link></td><td>{p.topic}</td><td>{p.published ? <Pill s="PAID">Live</Pill> : <Pill s="VOID">Draft</Pill>}</td><td>{p.publishedAt ? when(p.publishedAt, hours.timezone) : "Never"}</td><td>{when(p.updatedAt, hours.timezone)}</td></tr>)}</tbody></table></div> : <Empty>{q ? "No articles match." : "No articles yet. Start with one thing guests often ask."}</Empty>}
    </>
  );
}
