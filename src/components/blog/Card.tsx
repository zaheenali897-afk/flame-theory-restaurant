import Link from "next/link";
import type { PostCard } from "@/lib/blog";
import { Img } from "../site/Img";

export const longDate = (iso: string, timeZone: string) => new Intl.DateTimeFormat("en-GB", { day: "numeric", month: "long", year: "numeric", timeZone }).format(new Date(iso));

/** One article in a list. The lead article, and a last one left without a pair, sit beside their picture. */
export function Card({ p, timeZone, lead, wide, as: H = "h2" }: { p: PostCard; timeZone: string; lead?: boolean; wide?: boolean; as?: "h2" | "h3" }) {
  return (
    <article className={`group relative ${lead ? "grid items-end gap-x-10 gap-y-6 lg:grid-cols-[1.75fr_1fr]" : wide ? "grid items-end gap-x-10 gap-y-5 md:col-span-2 md:grid-cols-2" : "flex flex-col gap-5"}`}>
      <div className="aspect-[8/5] overflow-hidden bg-charcoal"><Img url={p.cover} alt={p.coverAlt} priority={lead} sizes={lead ? "(min-width:1024px) 62vw, 92vw" : "(min-width:768px) 46vw, 92vw"} className="h-full w-full object-cover transition-transform duration-[1.1s] ease-(--ease-heat) group-hover:scale-[1.03]" /></div>
      <div className="grid content-start gap-3">
        <H className={lead ? "text-[clamp(2.4rem,4.2vw,4.25rem)]" : "text-3xl md:text-4xl"}><Link href={`/blog/${p.slug}`} className="no-underline after:absolute after:inset-0 group-hover:underline group-hover:decoration-2 group-hover:underline-offset-4">{p.title}</Link></H>
        {p.excerpt && <p className="reading">{p.excerpt}</p>}
        <p className="font-semibold"><time dateTime={p.publishedAt}>{longDate(p.publishedAt, timeZone)}</time>, {p.minutes} minute read</p>
      </div>
    </article>
  );
}
