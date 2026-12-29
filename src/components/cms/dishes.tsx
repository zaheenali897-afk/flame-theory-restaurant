"use client";
import Link from "next/link";
import { useRef, useState } from "react";
import type { ProductCard, SiteData } from "@/lib/catalog";
import type { Section } from "@/lib/cms/schema";
import { formatMoney } from "@/lib/money";
import { Img } from "../site/Img";
import { Body, Cta, Title } from "./bits";

const pick = (s: Section, all: ProductCard[]) => { const ids = (s.content.products as string[]) ?? []; return ids.map((id) => all.find((p) => p.id === id)).filter((p): p is ProductCard => Boolean(p)); };

/** An unbroken strip of colour fields. Native horizontal scroll, so touch, trackpad and arrow keys all work. */
export function Featured({ s, data }: { s: Section; data: SiteData }) {
  const rail = useRef<HTMLUListElement>(null);
  const chosen = pick(s, data.products), items = chosen.length ? chosen : data.products.filter((p) => p.featured);
  const go = (d: number) => rail.current?.scrollBy({ left: d * (rail.current.firstElementChild?.clientWidth ?? 400), behavior: "smooth" });
  if (!items.length) return null;
  return (
    <>
      <div className="wrap grid items-end gap-6 pb-12 md:grid-cols-[1fr_auto]">
        <div className="grid gap-4"><Title s={s} /><Body s={s} /></div>
        <div className="flex items-center gap-3"><Cta s={s} className="btn btn-dark" />
          <button type="button" onClick={() => go(-1)} aria-label="Previous dishes" className="btn btn-line hidden !px-4 md:inline-flex"><Arrow flip /></button><button type="button" onClick={() => go(1)} aria-label="More dishes" className="btn btn-line hidden !px-4 md:inline-flex"><Arrow /></button></div>
      </div>
      <ul ref={rail} data-native-scroll className="flex snap-x snap-mandatory overflow-x-auto [scrollbar-width:none]">
        {items.map((p) => (
          <li key={p.id} data-m className="w-[78vw] shrink-0 snap-start sm:w-[44vw] lg:w-[27vw]">
            <Link href={`/dish/${p.slug}`} className="group block no-underline" style={{ background: p.category.color }}>
              <span className="relative block aspect-[4/5] overflow-hidden"><Img url={p.images[0]?.url ?? ""} alt={p.images[0]?.alt ?? ""} sizes="(min-width:1024px) 27vw, (min-width:640px) 44vw, 78vw" className="h-full w-full object-cover transition-transform duration-[1.1s] ease-(--ease-heat) group-hover:scale-[1.06]" />{p.soldOut && <SoldOut />}</span>
              <span className="flex min-h-[8.5rem] flex-col justify-between bg-burgundy p-5 text-ivory"><span className="text-2xl font-extrabold leading-none tracking-tight transition-[font-stretch] duration-500 ease-(--ease-heat) group-hover:[font-stretch:118%]">{p.name}</span><span className="flex justify-between font-semibold"><span>{p.heatC !== null && `${p.heatC}°C`}</span><span>{formatMoney(p.price, data.settings.ordering.currency)}</span></span></span>
            </Link>
          </li>
        ))}
      </ul>
    </>
  );
}
export const SoldOut = () => <span className="absolute left-4 top-4 rounded-[3px] bg-burgundy px-3 py-1.5 text-sm font-bold text-ivory">Sold out</span>;
export const Arrow = ({ flip }: { flip?: boolean }) => <svg width="20" height="20" viewBox="0 0 20 20" fill="none" stroke="currentColor" strokeWidth="2.4" aria-hidden className={flip ? "rotate-180" : ""}><path d="M3 10h13M10.5 4.5 16 10l-5.5 5.5" /></svg>;

/** The menu as a temperature scale. Hotter dishes are set wider, so the list draws its own graph. */
export function HeatMenu({ s, data }: { s: Section; data: SiteData }) {
  const chosen = pick(s, data.products);
  const items = (chosen.length ? chosen : data.products).filter((p) => p.heatC !== null).sort((a, b) => b.heatC! - a.heatC!).slice(0, Number(s.content.limit) || 7);
  const [on, setOn] = useState(0);
  if (!items.length) return null;
  const hot = items[0].heatC!, cool = items[items.length - 1].heatC!;
  const width = (h: number) => Math.round(66 + 56 * (hot === cool ? 1 : (h - cool) / (hot - cool)));
  return (
    <div className="wrap">
      <div className="mb-12 grid items-end gap-6 lg:grid-cols-2"><Title s={s} /><Body s={s} className="lg:justify-self-end" /></div>
      <div className="grid gap-10 lg:grid-cols-[1fr_minmax(0,26rem)]">
        <ol>
          {items.map((p, i) => (
            <li key={p.id} data-m className="border-t-2 border-(--line) last:border-b-2">
              <Link href={`/dish/${p.slug}`} onPointerEnter={() => setOn(i)} onFocus={() => setOn(i)} className="grid grid-cols-[4.6rem_1fr] items-center gap-4 py-4 no-underline sm:grid-cols-[8.5rem_1fr_auto] md:py-5">
                <span className="text-xl font-extrabold tabular-nums md:text-3xl">{p.heatC}°C</span>
                <span className={`text-[clamp(1.35rem,3.1vw,3.1rem)] font-extrabold leading-[0.95] tracking-tight transition-opacity duration-300 ${on === i ? "" : "lg:opacity-60"}`} style={{ fontStretch: `${width(p.heatC!)}%` }}>{p.name}</span>
                <span className="hidden font-reading text-lg sm:block">{p.cookTime}</span>
              </Link>
            </li>
          ))}
        </ol>
        <div className="relative hidden aspect-[4/5] self-start overflow-hidden lg:sticky lg:top-28 lg:block" aria-hidden>
          {items.map((p, i) => <Img key={p.id} url={p.images[0]?.url ?? ""} alt="" sizes="26rem" className={`absolute inset-0 h-full w-full object-cover transition-[clip-path,scale] duration-700 ease-(--ease-heat) ${on === i ? "z-10 scale-100 [clip-path:inset(0)]" : "scale-110 [clip-path:inset(100%_0_0_0)]"}`} />)}
        </div>
      </div>
    </div>
  );
}
