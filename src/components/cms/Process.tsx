"use client";
import { useRef, useState } from "react";
import { gsap, MOTION_OK, ScrollTrigger, useGSAP } from "@/lib/gsap";
import { groundClass, type Section } from "@/lib/cms/schema";
import { Coals } from "../site/Coals";
import { Img } from "../site/Img";
import { rows, str, Title } from "./bits";

/** While the starter photo of embers is in the dial, real footage of burning charcoal plays over it. Any other picture is shown as it is. */
const COALS = "/media/scene-embers-{w}.webp";

/** A dial that turns one stage per screen of scroll. It is pinned with position: sticky, so scrolling stays native. */
export function Process({ s }: { s: Section }) {
  const root = useRef<HTMLElement>(null), ring = useRef<SVGGElement>(null);
  const [at, setAt] = useState(0);
  const steps = rows(s, "steps"), n = Math.max(1, steps.length);
  useGSAP(() => {
    const mm = gsap.matchMedia();
    mm.add(MOTION_OK, () => {
      gsap.to(ring.current, { rotation: -360 * ((n - 1) / n), svgOrigin: "300 300", ease: "none", scrollTrigger: { trigger: root.current, start: "top top", end: "bottom bottom", scrub: 0.4 } });
      gsap.fromTo("[data-core]", { scale: 1.35 }, { scale: 1, ease: "none", scrollTrigger: { trigger: root.current, start: "top bottom", end: "bottom bottom", scrub: true } });
      ScrollTrigger.create({ trigger: root.current, start: "top top", end: "bottom bottom", onUpdate: (t) => setAt(Math.min(n - 1, Math.round(t.progress * (n - 1)))) });
    });
  }, { scope: root, dependencies: [n], revertOnUpdate: true });

  const ticks = 24 * n;
  return (
    <section ref={root} data-section={s.id} className={`${groundClass(s.styles.base?.bg ?? "#171715")} relative bg-(--s-bg) text-(--s-text)`}>
      {/* One tall track on wide screens; a plain stacked list for reduced motion. */}
      <div className="motion-safe:hidden wrap py-24"><Title s={s} /><ol className="mt-10 grid gap-10 md:grid-cols-2">{steps.map((p, i) => <li key={i}><p className="text-5xl font-extrabold">{p.reading}</p><h3 className="mt-2 text-2xl">{p.title}</h3><p className="reading mt-2">{p.text}</p></li>)}</ol></div>
      <div className="motion-reduce:hidden" style={{ height: `${n * 90 + 60}svh` }}>
        <div className="sticky top-0 grid h-[100svh] min-h-[600px] grid-rows-[auto_1fr] items-center gap-4 overflow-hidden py-[calc(var(--header)+8px)] lg:grid-cols-[1.05fr_1fr] lg:grid-rows-1 lg:py-0">
          <div className="relative mx-auto aspect-square w-[min(86vw,46svh)] lg:ml-[-6vw] lg:w-[min(56vw,104svh)]">
            <div className="absolute inset-[19%] overflow-hidden rounded-full"><div data-core className="relative h-full w-full"><Img url={str(s, "image")} alt={str(s, "alt")} sizes="(min-width:1024px) 40vw, 60vw" data-f="image" className="h-full w-full object-cover" />{str(s, "image") === COALS && <Coals />}</div></div>
            <svg viewBox="0 0 600 600" className="absolute inset-0 h-full w-full overflow-visible" aria-hidden>
              <g ref={ring}>
                {Array.from({ length: ticks }, (_, i) => { const major = i % 24 === 0, on = i <= at * 24; return <line key={i} x1="300" x2="300" y1={major ? 26 : 44} y2={major ? 74 : 62} stroke={on ? "var(--burnt)" : "currentColor"} strokeOpacity={on ? 1 : 0.45} strokeWidth={major ? 7 : 2.5} transform={`rotate(${(i / ticks) * 360 + 90} 300 300)`} style={{ transition: "stroke .3s, stroke-opacity .3s" }} />; })}
              </g>
              <path d="M588 300l22-13v26z" fill="var(--ember)" className="hidden lg:block" />
            </svg>
          </div>
          <div className="wrap lg:mx-0 lg:w-auto lg:pr-(--gutter)">
            <Title s={s} className="mb-6 !text-[clamp(1.9rem,3.6vw,3.6rem)]" />
            <ol className="relative min-h-[15rem]">
              {steps.map((p, i) => (
                <li key={i} data-f="steps" aria-hidden={i !== at} className={`absolute inset-0 transition-[opacity,translate] duration-500 ease-(--ease-heat) ${i === at ? "opacity-100" : i < at ? "-translate-y-6 opacity-0" : "translate-y-6 opacity-0"}`}>
                  <p className="text-[clamp(4rem,9vw,9rem)] font-black leading-[0.85] tracking-tighter transition-[font-stretch] duration-700" style={{ fontStretch: i === at ? "112%" : "62%" }}>{p.reading}</p>
                  <h3 className="mt-4 text-2xl md:text-3xl">{p.title}</h3><p className="reading mt-2 max-w-[40ch]">{p.text}</p>
                </li>
              ))}
            </ol>
          </div>
        </div>
      </div>
    </section>
  );
}
