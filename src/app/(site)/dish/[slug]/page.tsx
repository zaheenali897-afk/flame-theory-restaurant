import Link from "next/link";
import { notFound } from "next/navigation";
import { ReviewItem } from "@/components/cms/widgets";
import { DishView } from "@/components/shop/DishView";
import { ProductTile } from "@/components/shop/MenuBrowser";
import { JsonLd } from "@/components/site/JsonLd";
import { getProduct, getSiteData } from "@/lib/catalog";
import { siteUrl } from "@/lib/email";
import { src } from "@/lib/image";
import { toMajor } from "@/lib/money";

type P = { params: Promise<{ slug: string }>; searchParams: Promise<{ edit?: string }> };
export async function generateMetadata({ params }: P) {
  const p = await getProduct((await params).slug);
  return p ? { title: p.name, description: p.tagline || p.description, alternates: { canonical: `/dish/${p.slug}` }, openGraph: { images: p.images.slice(0, 1).map((i) => src(i.url, 960)) } } : {};
}
export default async function DishPage({ params, searchParams }: P) {
  const [{ slug }, { edit }] = await Promise.all([params, searchParams]);
  const [p, data] = await Promise.all([getProduct(slug), getSiteData()]);
  if (!p) notFound();
  const currency = data.settings.ordering.currency;
  const others = data.products.filter((x) => x.id !== p.id), same = others.filter((x) => x.category.slug === p.category.slug);
  const more = [...same, ...others.filter((x) => !same.includes(x) && x.featured)].slice(0, 4);
  const avg = p.reviews.length ? p.reviews.reduce((n, r) => n + r.rating, 0) / p.reviews.length : 0;
  return (
    <>
      <JsonLd data={{ "@context": "https://schema.org", "@type": "Product", name: p.name, description: p.description, image: p.images.map((i) => new URL(src(i.url, 1600), siteUrl()).href),
        offers: { "@type": "Offer", price: toMajor(p.price, currency), priceCurrency: currency, availability: `https://schema.org/${p.soldOut ? "OutOfStock" : "InStock"}` },
        ...(p.reviews.length && { aggregateRating: { "@type": "AggregateRating", ratingValue: avg.toFixed(1), reviewCount: p.reviews.length } }) }} />
      <DishView key={`${p.id}${edit ?? ""}`} p={p} currency={currency} editId={edit} />
      <section className="wrap py-24" aria-labelledby="reviews">
        <div className="mb-10 flex flex-wrap items-end justify-between gap-5"><h2 id="reviews" className="text-4xl md:text-6xl">What guests say</h2><Link href={`/account/reviews?dish=${p.id}`} className="btn btn-dark">Review this dish</Link></div>
        {p.reviews.length ? <div className="grid gap-x-8 gap-y-12 md:grid-cols-2 lg:grid-cols-3">{p.reviews.map((r) => <ReviewItem key={r.id} r={r} />)}</div> : <p className="reading">Nobody has reviewed this dish yet.</p>}
      </section>
      {more.length > 0 && <section className="wrap pb-32" aria-labelledby="more"><h2 id="more" className="mb-10 text-4xl md:text-6xl">Goes well beside it</h2><div className="grid gap-x-5 gap-y-12 sm:grid-cols-2 lg:grid-cols-4">{more.map((x) => <ProductTile key={x.id} p={x} currency={currency} />)}</div></section>}
    </>
  );
}
