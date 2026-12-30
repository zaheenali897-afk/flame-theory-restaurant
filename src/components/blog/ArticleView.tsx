import type { Article } from "@/lib/blog";
import { Img } from "../site/Img";
import { Rich } from "../site/Rich";
import { longDate } from "./Card";

/** The article itself: used by the public page and by the staff preview. */
export function ArticleView({ a, timeZone }: { a: Article; timeZone: string }) {
  return (
    <article>
      <header className="wrap grid gap-6 pb-12 pt-[calc(var(--header)+56px)] md:pt-[calc(var(--header)+88px)]">
        <h1 className="heat-in max-w-[17ch] text-[clamp(2.8rem,7.4vw,7rem)]">{a.title}</h1>
        {a.excerpt && <p className="rise max-w-[46ch] font-(family-name:--font-reading) text-2xl leading-snug">{a.excerpt}</p>}
        <p className="rise font-semibold"><time dateTime={a.publishedAt}>{longDate(a.publishedAt, timeZone)}</time>, {a.minutes} minute read</p>
      </header>
      {a.cover && <div className="wrap"><Img url={a.cover} alt={a.coverAlt} priority sizes="(min-width:1440px) 1440px, 92vw" className="aspect-[8/5] max-h-[86svh] w-full bg-charcoal object-cover" /></div>}
      <div className="wrap grid gap-14 pb-24 pt-14 md:gap-20 md:pt-20">
        {a.blocks.map((b, i) => b.type === "text"
          ? <div key={i} className="mx-auto w-full max-w-[62ch] text-[1.25rem]"><Rich text={b.text} /></div>
          : <figure key={i} className={`mx-auto w-full ${b.tall ? "max-w-[34rem]" : "max-w-[62rem]"}`}><Img url={b.url} alt={b.alt} sizes={b.tall ? "(min-width:640px) 34rem, 92vw" : "(min-width:1080px) 62rem, 92vw"} className={`w-full bg-charcoal object-cover ${b.tall ? "aspect-[4/5]" : "aspect-[3/2]"}`} />{b.caption && <figcaption className="mt-3 font-semibold">{b.caption}</figcaption>}</figure>)}
      </div>
    </article>
  );
}
