"use client";
import Link from "next/link";
import { useDeferredValue, useState } from "react";
import type { ProductCard, SiteData } from "@/lib/catalog";
import { formatMoney } from "@/lib/money";
import { useCart } from "../site/Cart";
import { Img } from "../site/Img";
import { SoldOut } from "../cms/dishes";

export function ProductTile({ p, currency, wide }: { p: ProductCard; currency: string; wide?: boolean }) {
  const { add, busy } = useCart();
  return (
    <article className={`group relative flex flex-col ${wide ? "sm:col-span-2 sm:flex-row" : ""}`}>
      <div className={`relative overflow-hidden ${wide ? "aspect-[4/5] sm:aspect-auto sm:w-1/2" : "aspect-[4/5]"}`} style={{ background: p.category.color }}>
        <Img url={p.images[0]?.url ?? ""} alt={p.images[0]?.alt ?? ""} sizes="(min-width:1024px) 25vw, (min-width:640px) 50vw, 92vw" className={`h-full w-full object-cover transition-transform duration-[1.1s] ease-(--ease-heat) group-hover:scale-105 ${p.soldOut ? "grayscale-[.7]" : ""}`} />{p.soldOut && <SoldOut />}
      </div>
      <div className={`flex flex-1 flex-col ${wide ? "pt-4 sm:justify-end sm:bg-burgundy sm:p-7 sm:text-ivory" : "pt-4"}`}>
        <h3 className={`tracking-tight ${wide ? "text-3xl lg:text-4xl" : "text-[1.45rem]"}`}><Link href={`/dish/${p.slug}`} className="no-underline after:absolute after:inset-0">{p.name}</Link></h3>
        <p className="mt-1.5 font-reading text-[1.08rem] leading-snug">{p.tagline}</p>
        {p.dietary.length > 0 && <p className="mt-2 text-[0.92rem] font-semibold">{p.dietary.join(", ")}</p>}
        <div className="mt-auto flex items-end justify-between gap-3 pt-4"><span className="text-xl font-extrabold tabular-nums">{formatMoney(p.price, currency)}</span>
          {!p.soldOut && !p.needsChoice && <button type="button" disabled={busy} onClick={() => add({ productId: p.id, choiceIds: [], quantity: 1 })} className={`btn btn-sm relative z-10 ${wide ? "btn-dark sm:[--btn:var(--tomato)]" : "btn-dark"}`} aria-label={`Add ${p.name} to order`}>Add</button>}</div>
      </div>
    </article>
  );
}

const SORTS = { menu: "Menu order", heat: "Hottest first", low: "Price, low to high", high: "Price, high to low", new: "Newest" } as const;

export function MenuBrowser({ data, category }: { data: SiteData; category?: string }) {
  const [q, setQ] = useState(""), [sort, setSort] = useState<keyof typeof SORTS>("menu"), [diet, setDiet] = useState<string[]>([]);
  const query = useDeferredValue(q.trim().toLowerCase()), currency = data.settings.ordering.currency;
  const pool = data.products.filter((p) => !category || p.category.slug === category), diets = [...new Set(pool.flatMap((p) => p.dietary))].sort();
  const hits = pool.filter((p) => (!query || `${p.name} ${p.tagline} ${p.category.name} ${p.fuel}`.toLowerCase().includes(query)) && diet.every((d) => p.dietary.includes(d)));
  const by = { menu: () => 0, heat: (a: ProductCard, b: ProductCard) => (b.heatC ?? -999) - (a.heatC ?? -999), low: (a: ProductCard, b: ProductCard) => a.price - b.price, high: (a: ProductCard, b: ProductCard) => b.price - a.price, new: (a: ProductCard, b: ProductCard) => b.createdAt.localeCompare(a.createdAt) }[sort];
  const list = [...hits].sort(by), grouped = !category && sort === "menu" && !query && !diet.length;
  const grid = "grid gap-x-5 gap-y-12 sm:grid-cols-2 lg:grid-cols-4";
  return (
    <div className="wrap">
      <nav aria-label="Categories" className="-mx-(--gutter) flex gap-2 overflow-x-auto px-(--gutter) pb-1 [scrollbar-width:none]" data-native-scroll>
        <Link href="/menu" aria-current={category ? undefined : "page"} className="chip shrink-0 no-underline">Everything</Link>
        {data.categories.map((c) => <Link key={c.id} href={`/menu/${c.slug}`} aria-current={category === c.slug ? "page" : undefined} className="chip shrink-0 no-underline">{c.name}</Link>)}
      </nav>
      <div className="mt-6 grid gap-4 border-y-2 border-(--line) py-5 lg:grid-cols-[1fr_auto_auto] lg:items-center">
        <input type="search" value={q} onChange={(e) => setQ(e.target.value)} placeholder="Search dishes" aria-label="Search dishes" className="input lg:max-w-sm" />
        {diets.length > 0 && <div role="group" aria-label="Dietary filters" className="flex flex-wrap gap-2">{diets.map((d) => <button key={d} type="button" className="chip" aria-pressed={diet.includes(d)} onClick={() => setDiet((x) => (x.includes(d) ? x.filter((y) => y !== d) : [...x, d]))}>{d}</button>)}</div>}
        <select aria-label="Sort dishes" value={sort} onChange={(e) => setSort(e.target.value as keyof typeof SORTS)} className="input lg:w-52">{Object.entries(SORTS).map(([k, v]) => <option key={k} value={k}>{v}</option>)}</select>
      </div>
      <p role="status" className={grouped ? "sr-only" : "mt-6 font-semibold"}>{list.length} {list.length === 1 ? "dish" : "dishes"}</p>
      {!list.length && <div className="py-16"><p className="reading">Nothing matches that. Try a different word or clear the filters.</p><button type="button" className="btn btn-dark mt-6" onClick={() => { setQ(""); setDiet([]); }}>Clear filters</button></div>}
      {grouped ? data.categories.map((c) => { const items = list.filter((p) => p.category.slug === c.slug); return items.length ? (
        <section key={c.id} aria-labelledby={`c-${c.slug}`} className="pt-20"><div className="mb-8 grid gap-3 md:grid-cols-[auto_1fr] md:items-end md:gap-8"><h2 id={`c-${c.slug}`} className="text-[clamp(2.6rem,6vw,5.5rem)]">{c.name}</h2><p className="reading !text-lg md:pb-1.5">{c.description}</p></div>
          <div className={grid}>{items.map((p, i) => <ProductTile key={p.id} p={p} currency={currency} wide={i === 0 && items.length % 4 === 3} />)}</div></section>) : null; })
        : <div className={`${grid} mt-8`}>{list.map((p) => <ProductTile key={p.id} p={p} currency={currency} />)}</div>}
    </div>
  );
}
