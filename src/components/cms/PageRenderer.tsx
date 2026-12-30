"use client";
import { memo, useRef } from "react";
import type { SiteData } from "@/lib/catalog";
import { groundClass, sectionCss, type Section } from "@/lib/cms/schema";
import { Img } from "../site/Img";
import { MenuBrowser } from "../shop/MenuBrowser";
import { BookingForm } from "../site/BookingForm";
import { FirstSection, Body, Cta, rows, str, Title } from "./bits";
import { Rich } from "../site/Rich";
import { Hero } from "./Hero";
import { Process } from "./Process";
import { Featured, HeatMenu } from "./dishes";
import { ContactForm, ImageBand, Newsletter, Offer, ReservePrompt, Reviews, Visit } from "./widgets";
import { useSectionMotion } from "./motion";

function Inner({ s, data, first }: { s: Section; data: SiteData; first: boolean }) {
  switch (s.type) {
    case "pageHeader": return (
      <div className={`wrap grid items-end gap-10 ${str(s, "image") ? "lg:grid-cols-[1.4fr_1fr]" : ""}`}><div className="grid gap-7"><Title s={s} as="h1" className={first ? "heat-in" : ""} /><Body s={s} className={first ? "rise" : ""} /></div>
        {str(s, "image") && <Img url={str(s, "image")} alt={str(s, "alt")} sizes="(min-width:1024px) 40vw, 90vw" priority data-m data-f="image" className="aspect-[4/5] w-full object-cover max-lg:aspect-[4/3]" />}</div>);
    case "statement": return <div className="wrap grid [justify-items:var(--s-justify,start)] gap-10"><p data-words data-f="text" className="max-w-[22ch] text-[clamp(2rem,min(var(--s-h-size,5.4rem),7.6vw),12rem)] font-(--s-h-weight,800) leading-[1.02] tracking-[-0.025em] text-balance" style={{ fontStretch: "var(--s-h-width,96%)" }}>{str(s, "text")}</p><Cta s={s} className="btn btn-light" /></div>;
    case "featured": return <Featured s={s} data={data} />;
    case "heat": return <HeatMenu s={s} data={data} />;
    case "imageBand": return <ImageBand s={s} />;
    case "split": return (
      <div className="wrap grid items-center gap-10 lg:grid-cols-12"><div className={`grid [justify-items:var(--s-justify,start)] gap-6 lg:col-span-5 ${s.content.side === "left" ? "lg:order-2 lg:col-start-8" : ""}`}><Title s={s} className="!text-[clamp(2.4rem,min(var(--s-h-size,4.6rem),5vw),16rem)] max-lg:!text-[clamp(2.4rem,min(var(--s-h-size,4.6rem),11vw),16rem)]" /><Body s={s} /><Cta s={s} className="btn btn-dark" /></div>
        <div className={`overflow-hidden lg:col-span-6 ${s.content.side === "left" ? "" : "lg:col-start-7"}`}><div data-media className="scale-[1.12]"><Img url={str(s, "image")} alt={str(s, "alt")} sizes="(min-width:1024px) 50vw, 90vw" data-f="image" className="aspect-[5/6] w-full object-cover [object-position:var(--s-img,center)] max-lg:aspect-[4/3]" /></div></div></div>);
    case "offer": return <Offer s={s} />;
    case "reviews": return <Reviews s={s} data={data} />;
    case "reserve": return <ReservePrompt s={s} data={data} />;
    case "visit": return <Visit s={s} data={data} />;
    case "newsletter": return <Newsletter s={s} />;
    case "contact": return <ContactForm s={s} data={data} />;
    case "faq": return <div className="wrap grid gap-10 lg:grid-cols-[1fr_1.4fr]"><Title s={s} /><div>{rows(s, "items").map((i, k) => <details key={k} data-m data-f="items" className="group border-t-2 border-(--line) py-5 last:border-b-2"><summary className="flex list-none items-center justify-between gap-6 text-xl font-bold">{i.q}<span aria-hidden className="text-3xl leading-none transition-transform duration-300 group-open:rotate-45">+</span></summary><p className="reading mt-3 whitespace-pre-line">{i.a}</p></details>)}</div></div>;
    case "text": return <div className="wrap" data-f="body"><Title s={s} className="mb-8" /><Rich text={str(s, "body")} /></div>;
    case "menu": return <MenuBrowser data={data} />;
    case "booking": return <div className="wrap"><Title s={s} className="mb-4" /><Body s={s} className="mb-10" /><BookingForm data={data} /></div>;
    default: return null;
  }
}

const SectionView = memo(function SectionView({ s, data, first }: { s: Section; data: SiteData; first: boolean }) {
  const ref = useRef<HTMLElement>(null);
  useSectionMotion(ref, s.motion);
  return <section ref={ref} data-section={s.id} className={`sec ${groundClass(s.styles.base?.bg)}`}><FirstSection value={first}><Inner s={s} data={data} first={first} /></FirstSection></section>;
});

export function PageRenderer({ sections, data }: { sections: Section[]; data: SiteData }) {
  return (
    <>
      <style dangerouslySetInnerHTML={{ __html: sections.map(sectionCss).join("") }} />
      {sections.map((s, i) => (s.type === "hero" ? <Hero key={s.id} s={s} /> : s.type === "process" ? <Process key={s.id} s={s} /> : <SectionView key={s.id} s={s} data={data} first={i === 0} />))}
    </>
  );
}
