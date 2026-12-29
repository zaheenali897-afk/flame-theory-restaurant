"use client";
import dynamic from "next/dynamic";
import { Component, useCallback, useEffect, useRef, useState, useSyncExternalStore } from "react";
import { gsap, MOTION_OK, ScrollTrigger, useGSAP } from "@/lib/gsap";
import type { Section } from "@/lib/cms/schema";
import { Flame, type FlameHandle } from "../site/Flame";
import { Img } from "../site/Img";
import type { HeroState } from "./BurgerScene";
import { Cta, rows, str } from "./bits";

const BurgerScene = dynamic(() => import("./BurgerScene"), { ssr: false });
/** If the 3D model cannot load or draw, the hero shows a picture instead of failing the page. */
class Guard extends Component<{ onFail: () => void; children: React.ReactNode }, { failed: boolean }> {
  state = { failed: false };
  static getDerivedStateFromError() { return { failed: true }; }
  componentDidCatch() { this.props.onFail(); }
  render() { return this.state.failed ? null : this.props.children; }
}
const watch = (query: string) => (cb: () => void) => { const m = matchMedia(query); m.addEventListener("change", cb); return () => m.removeEventListener("change", cb); };
// Checked once and released: browsers only allow a handful of live WebGL contexts.
let webglOk: boolean | undefined;
const hasWebgl = () => {
  if (webglOk === undefined) { try { const gl = document.createElement("canvas").getContext("webgl2"); webglOk = Boolean(gl); gl?.getExtension("WEBGL_lose_context")?.loseContext(); } catch { webglOk = false; } }
  return webglOk;
};
const never = () => () => {};

export function Hero({ s }: { s: Section }) {
  const track = useRef<HTMLElement>(null), stage = useRef<HTMLDivElement>(null), word = useRef<HTMLHeadingElement>(null);
  const flame = useRef<FlameHandle>({ heat: 0.15 });
  const state = useRef<HeroState>({ open: 0, turn: 0, notes: [] });
  const [active, setActive] = useState(false), [ready, setReady] = useState(false), [step, setStep] = useState(-1);
  const still = useSyncExternalStore(watch(MOTION_OK), () => !matchMedia(MOTION_OK).matches, () => false);
  const [broken, setBroken] = useState(false);
  const webgl = useSyncExternalStore(never, hasWebgl, () => true);
  const notes = rows(s, "layers").slice(0, 6);
  const mark = str(s, "wordmark") || "Flame Theory";
  const onReady = useCallback(() => setReady(true), []);

  useEffect(() => {
    const io = new IntersectionObserver(([e]) => setActive(e.isIntersecting), { rootMargin: "10%" });
    io.observe(stage.current!);
    return () => io.disconnect();
  }, []);

  useGSAP(() => {
    const mm = gsap.matchMedia();
    mm.add(MOTION_OK, () => {
      const letters = gsap.utils.toArray<HTMLElement>("[data-letter]");
      // Heat model: each letter's width follows the fire below it (scroll) and the pointer above it.
      const heat = { scroll: 0, x: -1e4, warm: 0 };
      const setters = letters.map((l, i) => { const w = { v: 62 }; const set = () => { l.style.fontStretch = `${w.v.toFixed(1)}%`; }; return { l, i, to: gsap.quickTo(w, "v", { duration: 0.7, ease: "power3.out", onUpdate: set }), cx: 0 }; });
      const measure = () => setters.forEach((k) => { const r = k.l.getBoundingClientRect(); k.cx = r.left + r.width / 2; });
      const apply = () => setters.forEach((k) => { const near = Math.exp(-(((k.cx - heat.x) / 170) ** 2)) * heat.warm; k.to(gsap.utils.clamp(62, 125, 74 + heat.scroll * 26 + near * 44 + Math.sin(k.i * 1.7) * 5)); });
      measure(); apply();
      const move = (e: PointerEvent) => { heat.x = e.clientX; heat.warm = 1; apply(); };
      const leave = () => { heat.warm = 0; apply(); };
      stage.current!.addEventListener("pointermove", move); stage.current!.addEventListener("pointerleave", leave); window.addEventListener("resize", measure);

      const phase = gsap.parseEase("power2.inOut");
      ScrollTrigger.create({
        trigger: track.current, start: "top top", end: "bottom bottom",
        onUpdate: ({ progress: p }) => {
          const r = (a: number, b: number) => gsap.utils.clamp(0, 1, (p - a) / (b - a));
          state.current.open = phase(r(0.06, 0.34)) - phase(r(0.72, 0.9)); state.current.turn = p * 0.85;
          flame.current.heat = 0.15 + p * 0.85; heat.scroll = p; apply();
          const n = notes.length; setStep(p < 0.24 || p > 0.75 ? -1 : Math.min(n - 1, Math.floor(r(0.24, 0.74) * n)));
        },
      });
      const tl = gsap.timeline({ scrollTrigger: { trigger: track.current, start: "top top", end: "bottom bottom", scrub: true }, defaults: { ease: "none" } });
      tl.to("[data-intro]", { autoAlpha: 0, y: -40, duration: 0.08 }, 0.04)
        .to(word.current, { yPercent: -18, scale: 0.94, duration: 1 }, 0)
        // The name steps back while the notes are being read, then returns.
        .to("[data-word]", { opacity: 0, duration: 0.09 }, 0.15).to("[data-word]", { opacity: 1, duration: 0.1 }, 0.76)
        .fromTo("[data-closing]", { autoAlpha: 0, y: 50 }, { autoAlpha: 1, y: 0, duration: 0.08 }, 0.88);
      return () => { stage.current?.removeEventListener("pointermove", move); stage.current?.removeEventListener("pointerleave", leave); window.removeEventListener("resize", measure); };
    });
  }, { scope: track, dependencies: [mark, notes.length], revertOnUpdate: true });

  const words = mark.split(" ");
  return (
    <section ref={track} data-section={s.id} className={`on-dark relative text-(--s-text) ${still ? "" : "h-[420svh]"}`} aria-label={mark}>
      <div ref={stage} className="sticky top-0 h-[100svh] min-h-[560px] overflow-hidden bg-burgundy">
        <Flame control={flame} heat={still ? 0.35 : 0.15} className="absolute inset-0" />
        <h1 ref={word} className="pointer-events-none absolute inset-x-0 top-[calc(var(--header)+1vh)] text-center text-[clamp(4.6rem,19.5vw,24rem)] font-black leading-[0.8] tracking-[-0.035em] md:top-[calc(50%-0.86em)]" data-f="wordmark">
          <span className="sr-only">{mark}</span>
          {words.map((w, i) => <span key={i} aria-hidden data-word className="block uppercase">{[...w].map((l, j) => <span key={j} data-letter className="inline-block" style={{ fontStretch: "74%" }}>{l}</span>)}</span>)}
        </h1>
        <div className="absolute inset-0">
          {webgl && !broken ? <div className={`h-full transition-opacity duration-500 ${ready ? "opacity-100" : "opacity-0"}`}><Guard onFail={() => setBroken(true)}><BurgerScene state={state} still={still} active={active} onReady={onReady} /></Guard></div>
            : <Img data-fallback url="/media/theory-burger-{w}.webp" alt="" sizes="60vw" priority className="mx-auto h-full w-auto object-contain py-[14vh]" />}
          <ul className="hidden lg:block">
            {notes.map((n, i) => (
              <li key={i} ref={(el) => { state.current.notes[i] = el; }} className="absolute left-0 top-0">
                <div data-f="layers" className={`absolute top-0 w-[19rem] -translate-y-1/2 transition-opacity duration-500 ${i % 2 ? "left-0" : "right-0 text-right"} ${step >= i || still ? "opacity-100" : "opacity-0"}`}>
                  <span aria-hidden className={`absolute top-1/2 h-0.5 w-16 bg-current transition-transform duration-700 ease-(--ease-heat) ${i % 2 ? "left-0 origin-left" : "right-0 origin-right"} ${step >= i || still ? "" : "scale-x-0"}`} />
                  <p className={`flex flex-col rounded-[3px] bg-burgundy p-4 ${i % 2 ? "ml-16" : "mr-16"}`}><strong className="text-3xl font-extrabold leading-none">{n.reading}</strong><span className="mt-1 font-bold">{n.name}</span><span className="font-reading text-[1.02rem] leading-snug">{n.note}</span></p>
                </div>
              </li>
            ))}
          </ul>
        </div>
        <div aria-hidden className="absolute inset-x-0 bottom-0 px-(--gutter) pb-8 lg:hidden">
          {notes.map((n, i) => <p key={i} className={`absolute inset-x-(--gutter) bottom-8 rounded-[3px] bg-burgundy p-4 transition-opacity duration-300 ${step === i ? "opacity-100" : "opacity-0"}`}><strong className="text-2xl font-extrabold">{n.reading}</strong> <span className="font-bold">{n.name}</span><br /><span className="font-reading">{n.note}</span></p>)}
        </div>
        <div data-intro className="wrap absolute inset-x-0 bottom-7 flex flex-col gap-5 md:bottom-10 md:flex-row md:items-end md:justify-between">
          <div className="max-w-[22rem] rounded-[3px] bg-burgundy p-5 md:max-w-[25rem]">
            <p data-f="heading" className="text-2xl font-extrabold leading-[1.05] tracking-tight md:text-[1.75rem]">{str(s, "heading")}</p>
            {str(s, "body") && <p data-f="body" className="mt-2 font-reading text-lg leading-snug">{str(s, "body")}</p>}
          </div>
          <div className="flex flex-wrap gap-3"><Cta s={s} k="primary" className="btn btn-light" /><Cta s={s} k="secondary" className="btn btn-dark" /></div>
        </div>
        <div data-closing className={`wrap absolute inset-x-0 bottom-10 flex flex-col items-center gap-5 text-center ${still ? "hidden" : "invisible"}`}>
          {str(s, "closing") && <p data-f="closing" className="max-w-[24ch] rounded-[3px] bg-burgundy px-6 py-4 text-2xl font-extrabold leading-tight md:text-4xl">{str(s, "closing")}</p>}
          <Cta s={s} k="primary" className="btn btn-light" />
        </div>
      </div>
    </section>
  );
}
