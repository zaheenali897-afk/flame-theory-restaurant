import type { Metadata } from "next";
import Link from "next/link";
import { notFound } from "next/navigation";
import { ArticleView } from "@/components/blog/ArticleView";
import { Card } from "@/components/blog/Card";
import { ProductTile } from "@/components/shop/MenuBrowser";
import { JsonLd } from "@/components/site/JsonLd";
import { getPost, getPosts } from "@/lib/blog";
import { getSiteData } from "@/lib/catalog";
import { siteUrl } from "@/lib/email";
import { src } from "@/lib/image";

type P = { params: Promise<{ slug: string }> };
export async function generateMetadata({ params }: P): Promise<Metadata> {
  const p = await getPost((await params).slug);
  return p ? { title: p.title, description: p.excerpt || undefined, alternates: { canonical: `/blog/${p.slug}` }, openGraph: { type: "article", title: p.title, description: p.excerpt || undefined, publishedTime: p.publishedAt, modifiedTime: p.updatedAt, images: p.cover ? [src(p.cover, 1600)] : [] } } : {};
}
export default async function ArticlePage({ params }: P) {
  const { slug } = await params;
  const [a, posts, data] = await Promise.all([getPost(slug), getPosts(), getSiteData()]);
  if (!a) notFound();
  const others = posts.filter((p) => p.slug !== a.slug), more = [...others.filter((p) => p.topic === a.topic), ...others.filter((p) => p.topic !== a.topic)].slice(0, 2);
  const dish = data.products.find((p) => p.id === a.productId), tz = data.settings.hours.timezone, u = siteUrl();
  return (
    <>
      <JsonLd data={{ "@context": "https://schema.org", "@type": "BlogPosting", headline: a.title, description: a.excerpt, datePublished: a.publishedAt, dateModified: a.updatedAt, mainEntityOfPage: `${u}/blog/${a.slug}`, ...(a.cover && { image: new URL(src(a.cover, 1600), u).href }), author: { "@type": "Organization", name: data.settings.brand.name, url: u } }} />
      <ArticleView a={a} timeZone={tz} />
      {dish && <section className="bg-charcoal py-24" aria-labelledby="dish"><div className="wrap grid items-center gap-10 md:grid-cols-[1.4fr_1fr]"><h2 id="dish" className="max-w-[12ch] text-5xl md:text-7xl">Or let us cook it</h2><div className="w-full max-w-sm"><ProductTile p={dish} currency={data.settings.ordering.currency} /></div></div></section>}
      {more.length > 0 && <section className="wrap py-24 md:py-32" aria-labelledby="more"><div className="mb-10 flex flex-wrap items-end justify-between gap-5"><h2 id="more" className="text-4xl md:text-6xl">Read next</h2><Link href="/blog" className="btn btn-line">All articles</Link></div><div className="grid gap-x-10 gap-y-16 md:grid-cols-2">{more.map((p) => <Card key={p.slug} p={p} timeZone={tz} as="h3" />)}</div></section>}
    </>
  );
}
