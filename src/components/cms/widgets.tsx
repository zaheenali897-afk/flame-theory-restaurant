"use client";
import Link from "next/link";
import { useRouter } from "next/navigation";
import { useRef, useState } from "react";
import type { ReviewCard, SiteData } from "@/lib/catalog";
import type { Section } from "@/lib/cms/schema";
import { DAYS } from "@/lib/settings-schema";
import { isOpenNow, localNow, prettyTime, weekday } from "@/lib/schedule";
import { sendMessage, subscribe } from "@/server/actions/guest";
import { gsap, MOTION_OK, useGSAP } from "@/lib/gsap";
import { Form, FieldRow, Submit } from "../site/Form";
import { Img } from "../site/Img";
import { Body, Cta, link, str, Title } from "./bits";

export function Stars({ value, className = "" }: { value: number; className?: string }) {
  return <span role="img" aria-label={`${value.toFixed(value % 1 ? 1 : 0)} out of 5 stars`} className={`relative inline-block whitespace-nowrap text-xl leading-none tracking-[0.1em] ${className}`}><span aria-hidden className="opacity-30">★★★★★</span><span aria-hidden className="absolute inset-0 overflow-hidden text-tomato" style={{ width: `${(value / 5) * 100}%` }}>★★★★★</span></span>;
}
export function ReviewItem({ r }: { r: ReviewCard | (Omit<ReviewCard, "product"> & { product: null }) }) {
  return (
    <article className="flex h-full flex-col gap-4 border-t-2 border-(--line) pt-5">
      <Stars value={r.rating} /><p className="reading whitespace-pre-line">{r.body}</p>
      {r.image && <Img url={r.image} alt={`Photo from ${r.displayName}`} sizes="24rem" className="max-h-72 w-full object-cover" />}
      <footer className="mt-auto text-[0.95rem]"><strong>{r.displayName}</strong>{r.verified && <span className="ml-2 rounded-[3px] bg-sage px-2 py-0.5 text-sm font-semibold text-burgundy">Verified purchase</span>}<br />{r.product && <>{r.product.name}, </>}<time dateTime={r.createdAt}>{new Intl.DateTimeFormat("en-GB", { day: "numeric", month: "long", year: "numeric", timeZone: "UTC" }).format(new Date(r.createdAt))}</time></footer>
    </article>
  );
}
export function Reviews({ s, data }: { s: Section; data: SiteData }) {
  const list = data.reviews.slice(0, Number(s.content.limit) || 6), { count, average } = data.reviewStats;
  return (
    <div className="wrap">
      <div className="mb-10 flex flex-wrap items-end justify-between gap-6"><Title s={s} />{count > 0 && <p data-m className="flex items-center gap-3 text-lg"><strong className="text-5xl font-extrabold">{average.toFixed(1)}</strong><span><Stars value={average} /><br />{count} {count === 1 ? "review" : "reviews"}</span></p>}</div>
      {list.length ? <div className="grid gap-x-8 gap-y-12 md:grid-cols-2 lg:grid-cols-3">{list.map((r) => <div key={r.id} data-m><ReviewItem r={r} /></div>)}</div> : <p data-m data-f="empty" className="reading">{str(s, "empty")}</p>}
      <Link href="/account/reviews" data-m className="btn btn-dark mt-10">Write a review</Link>
    </div>
  );
}

export function ReservePrompt({ s, data }: { s: Section; data: SiteData }) {
  const router = useRouter(), r = data.settings.reservations;
  const today = localNow(data.settings.hours.timezone).date;
  if (!r.enabled) return null;
  return (
    <div className="wrap grid items-center gap-10 lg:grid-cols-[1fr_minmax(0,40%)]">
      <div className="grid [justify-items:var(--s-justify,start)] gap-6"><Title s={s} /><Body s={s} />
        <form data-m className="mt-2 flex w-full flex-wrap items-end gap-3" onSubmit={(e) => { e.preventDefault(); const f = new FormData(e.currentTarget); router.push(`/reservations?date=${f.get("date")}&guests=${f.get("guests")}`); }}>
          <label className="field min-w-44 flex-1 sm:flex-none"><span>Date</span><input className="input" type="date" name="date" min={today} defaultValue={today} required suppressHydrationWarning /></label>
          <label className="field w-28"><span>Guests</span><input className="input" type="number" name="guests" min={1} max={r.maxParty} defaultValue={2} required /></label>
          <button className="btn btn-dark">See times</button>
        </form>
      </div>
      {str(s, "image") && <div className="overflow-hidden" data-m><div data-media><Img url={str(s, "image")} alt={str(s, "alt")} sizes="(min-width:1024px) 40vw, 90vw" data-f="image" className="aspect-[4/5] w-full object-cover max-lg:aspect-[4/3]" /></div></div>}
    </div>
  );
}

export function Hours({ data }: { data: SiteData }) {
  const { hours } = data.settings, today = weekday(localNow(hours.timezone).date);
  return <dl className="w-full max-w-md" suppressHydrationWarning>{[1, 2, 3, 4, 5, 6, 0].map((d) => <div key={d} suppressHydrationWarning className={`flex justify-between gap-6 border-t-2 border-(--line) py-2.5 ${d === today ? "font-extrabold" : ""}`}><dt>{DAYS[d]}</dt><dd>{hours.days[d].closed ? "Closed" : `${prettyTime(hours.days[d].open)} to ${prettyTime(hours.days[d].close)}`}</dd></div>)}</dl>;
}
export function Visit({ s, data }: { s: Section; data: SiteData }) {
  const c = data.settings.contact, open = isOpenNow(data.settings), any = c.address || c.city || c.phone || c.email;
  return (
    <div className="wrap grid gap-12 lg:grid-cols-2">
      <div className="grid content-start [justify-items:var(--s-justify,start)] gap-6"><Title s={s} /><Body s={s} />
        {any ? <address data-m className="grid gap-2 text-2xl font-bold not-italic leading-snug">{(c.address || c.city) && <span>{[c.address, c.city].filter(Boolean).join(", ")}</span>}{c.phone && <a className="link" href={`tel:${c.phone.replace(/[^+\d]/g, "")}`}>{c.phone}</a>}{c.email && <a className="link" href={`mailto:${c.email}`}>{c.email}</a>}</address> : <Link data-m href="/contact" className="btn">Contact us</Link>}
        {c.mapUrl && <a data-m href={c.mapUrl} target="_blank" rel="noopener noreferrer" className="btn btn-dark">Get directions</a>}
      </div>
      <div data-m className="lg:justify-self-end lg:pt-3"><p className="mb-4 text-lg font-bold" suppressHydrationWarning>{open ? "Open now" : "Closed right now"}</p><Hours data={data} /></div>
    </div>
  );
}
export function Newsletter({ s }: { s: Section }) {
  return (
    <div className="wrap grid items-end gap-8 lg:grid-cols-2"><div className="grid gap-4"><Title s={s} /><Body s={s} /></div>
      <Form action={subscribe} reset className="flex w-full flex-wrap items-end gap-3" data-m><div className="min-w-60 flex-1"><FieldRow label="Email" name="email" type="email" autoComplete="email" required /></div><Submit className="btn btn-dark">Sign up</Submit></Form></div>
  );
}
export function ContactForm({ s, data }: { s: Section; data: SiteData }) {
  const c = data.settings.contact;
  return (
    <div className="wrap grid gap-12 lg:grid-cols-[1fr_1.1fr]">
      <div className="grid content-start gap-6"><Title s={s} /><Body s={s} />{c.phone && <a className="link justify-self-start text-2xl font-bold" href={`tel:${c.phone.replace(/[^+\d]/g, "")}`}>{c.phone}</a>}{c.email && <a className="link justify-self-start text-2xl font-bold" href={`mailto:${c.email}`}>{c.email}</a>}</div>
      <Form action={sendMessage} reset className="grid gap-5"><div className="grid gap-5 sm:grid-cols-2"><FieldRow label="Name" name="name" autoComplete="name" required /><FieldRow label="Email" name="email" type="email" autoComplete="email" required /></div><FieldRow label="Subject (optional)" name="subject" /><FieldRow label="Message" name="body" area required /><Submit>Send message</Submit></Form>
    </div>
  );
}

/** Opens from an inset frame to the full width of the window as it crosses the screen. */
export function ImageBand({ s }: { s: Section }) {
  const root = useRef<HTMLDivElement>(null);
  const on = s.motion.preset !== "none";
  useGSAP(() => {
    if (!on) return;
    gsap.matchMedia().add(MOTION_OK, () => {
      gsap.fromTo("[data-frame]", { clipPath: "inset(14% 24% 14% 24%)" }, { clipPath: "inset(0% 0% 0% 0%)", ease: "none", scrollTrigger: { trigger: root.current, start: "top 85%", end: "top 8%", scrub: true } });
      gsap.fromTo("[data-zoom]", { scale: 1.3 }, { scale: 1, ease: "none", scrollTrigger: { trigger: root.current, start: "top bottom", end: "bottom bottom", scrub: true } });
    });
  }, { scope: root, dependencies: [on], revertOnUpdate: true });
  return (
    <div ref={root} className="relative"><div data-frame className="h-[92svh] overflow-hidden max-md:h-[64svh]"><div data-zoom className="h-full"><Img url={str(s, "image")} alt={str(s, "alt")} sizes="100vw" data-f="image" className="h-full w-full object-cover [object-position:var(--s-img,center)]" /></div></div>
      {(str(s, "heading") || link(s, "button")?.label) && <div className="absolute inset-x-0 bottom-0"><div className="wrap flex flex-wrap items-end justify-between gap-4 pb-8 md:pb-12">{str(s, "heading") && <p data-f="heading" className="max-w-[20ch] rounded-[3px] bg-burgundy px-5 py-4 text-2xl font-extrabold leading-[1.02] tracking-tight text-ivory md:text-4xl">{str(s, "heading")}</p>}<Cta s={s} /></div></div>}</div>
  );
}
export function Offer({ s }: { s: Section }) {
  const [copied, setCopied] = useState(false), code = str(s, "code");
  return (
    <div className="wrap grid items-center gap-10 md:grid-cols-[1fr_auto]"><div className="grid [justify-items:var(--s-justify,start)] gap-6"><Title s={s} /><Body s={s} /><div className="flex flex-wrap gap-3"><Cta s={s} className="btn btn-dark" />{code && <button type="button" data-m data-f="code" className="btn btn-line" onClick={() => navigator.clipboard.writeText(code).then(() => setCopied(true))}>{copied ? "Copied" : `Copy code ${code}`}</button>}</div></div>
      {str(s, "image") && <Img url={str(s, "image")} alt={str(s, "alt")} sizes="22rem" data-m data-f="image" className="aspect-[4/5] w-[min(22rem,80vw)] object-cover" />}</div>
  );
}
