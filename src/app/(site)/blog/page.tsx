import Link from "next/link";
import { Card } from "@/components/blog/Card";
import { getPosts } from "@/lib/blog";
import { getSettings } from "@/lib/settings";

const SIZE = 13;
export const metadata = { title: "Blog", description: "How fire cooks, and how to use it at home: charcoal, browning, skewers, corn and burnt cheesecake.", alternates: { canonical: "/blog" } };

export default async function Blog({ searchParams }: { searchParams: Promise<Record<string, string | string[] | undefined>> }) {
  const [q, posts, { hours }] = await Promise.all([searchParams, getPosts(), getSettings()]);
  const topics = [...new Set(posts.map((p) => p.topic).filter(Boolean))], topic = topics.find((t) => t === q.topic) ?? "";
  const list = topic ? posts.filter((p) => p.topic === topic) : posts;
  const pages = Math.max(1, Math.ceil(list.length / SIZE)), page = Math.min(pages, Math.max(1, Math.floor(Number(q.page)) || 1));
  const [lead, ...rest] = list.slice((page - 1) * SIZE, page * SIZE);
  const to = (t: string, n = 1) => { const s = new URLSearchParams({ ...(t && { topic: t }), ...(n > 1 && { page: String(n) }) }).toString(); return `/blog${s && `?${s}`}`; };
  return (
    <div className="wrap pb-32 pt-[calc(var(--header)+56px)] md:pt-[calc(var(--header)+88px)]">
      <header className="mb-12 grid gap-8"><h1 className="heat-in text-[clamp(3.2rem,9vw,8.5rem)]">Notes from the fire</h1>
        {topics.length > 1 && <nav aria-label="Topics" className="flex flex-wrap gap-2">{["", ...topics].map((t) => <Link key={t} href={to(t)} scroll={false} aria-current={t === topic ? "page" : undefined} className="chip no-underline">{t || "Everything"}</Link>)}</nav>}</header>
      {lead ? <><Card p={lead} timeZone={hours.timezone} lead />{rest.length > 0 && <div className="mt-24 grid gap-x-10 gap-y-20 md:grid-cols-2">{rest.map((p, i) => <Card key={p.slug} p={p} timeZone={hours.timezone} wide={rest.length % 2 === 1 && i === rest.length - 1} />)}</div>}</> : <p className="reading">Nothing here yet. The first article is on its way.</p>}
      {pages > 1 && <nav aria-label="Pages" className="mt-24 flex items-center gap-5">{page > 1 && <Link href={to(topic, page - 1)} className="btn btn-line">Newer</Link>}<span>Page {page} of {pages}</span>{page < pages && <Link href={to(topic, page + 1)} className="btn btn-line">Older</Link>}</nav>}
    </div>
  );
}
