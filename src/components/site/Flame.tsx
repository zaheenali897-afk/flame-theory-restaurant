"use client";
import { useEffect, useRef } from "react";
import { FLAME_LIGHT } from "./flame-light";

/** `heat` goes in (0 to 1, how far the fire has taken hold); the video and the light it gives off come out. */
export type FlameHandle = { heat: number; light: number; video: HTMLVideoElement | null };
type Shape = keyof typeof FLAME_LIGHT;
const SIZE: Record<Shape, string> = { wide: 'video/webm; codecs="av01.0.08M.10"', tall: 'video/webm; codecs="av01.0.05M.10"' };

/** AV1 is half the size, but only worth it where the device decodes it in hardware. Everything plays the H.264 file. */
async function pickFile(shape: Shape) {
  try {
    const video = shape === "wide" ? { width: 1920, height: 1080, bitrate: 2.4e6 } : { width: 720, height: 1280, bitrate: 1.6e6 };
    const r = await navigator.mediaCapabilities.decodingInfo({ type: "file", video: { contentType: SIZE[shape], framerate: 24, ...video } });
    if (r.supported && r.smooth && r.powerEfficient) return `/fire/${shape}.webm`;
  } catch { /* fall through */ }
  return `/fire/${shape}.mp4`;
}

/**
 * Filmed fire on black, added to the ground behind it as light. The first frame is a still picture that paints with the page;
 * the footage loads once the page is idle, plays only while it is on screen, and never plays for reduced motion or data saving.
 */
export function Flame({ control, heat = 0.6, priority = false, className = "" }: { control?: React.RefObject<FlameHandle>; heat?: number; priority?: boolean; className?: string }) {
  const root = useRef<HTMLDivElement>(null), video = useRef<HTMLVideoElement>(null);
  useEffect(() => {
    const el = root.current!, v = video.current!, out = control?.current;
    const saving = (navigator as Navigator & { connection?: { saveData?: boolean } }).connection?.saveData;
    if (matchMedia("(prefers-reduced-motion: reduce)").matches || saving) return;
    const tall = matchMedia("(max-aspect-ratio: 1/1)");
    let on = false, live = true, raf = 0, shape: Shape = tall.matches ? "tall" : "wide", level = heat;
    const load = async () => { shape = tall.matches ? "tall" : "wide"; const url = await pickFile(shape); if (!live || v.src.endsWith(url)) return; v.src = url; if (on) v.play().catch(() => {}); };
    const tick = () => {
      raf = requestAnimationFrame(tick);
      const table = FLAME_LIGHT[shape], lit = parseInt(table[Math.floor(v.currentTime * 24) % table.length], 36) / 35;
      if (out) { out.light = lit; level += (out.heat - level) * 0.12; el.style.setProperty("--fire", (0.86 + level * 0.14).toFixed(3)); }
    };
    const show = () => { v.style.opacity = "1"; if (out) out.video = v; };
    let asked = false;
    const io = new IntersectionObserver(([e]) => {
      on = e.isIntersecting; cancelAnimationFrame(raf);
      if (!on) return v.pause();
      if (!asked) { asked = true; if ("requestIdleCallback" in window) requestIdleCallback(() => void load(), { timeout: 1500 }); else setTimeout(() => void load(), 300); }
      else v.play().catch(() => {});
      if (out) tick();
    }, { rootMargin: "15%" });
    const swap = () => void (asked && load());
    v.addEventListener("playing", show); tall.addEventListener("change", swap); io.observe(el);
    return () => { live = false; io.disconnect(); cancelAnimationFrame(raf); v.removeEventListener("playing", show); tall.removeEventListener("change", swap); v.pause(); v.removeAttribute("src"); v.load(); if (out) out.video = null; };
  }, [control, heat]);
  const fit = "absolute inset-0 h-full w-full object-cover object-bottom";
  return (
    <div ref={root} aria-hidden className={`pointer-events-none mix-blend-screen ${className}`} style={{ opacity: `var(--fire, ${0.86 + heat * 0.14})` }}>
      <picture><source media="(max-aspect-ratio: 1/1)" srcSet="/fire/tall.webp" /><img src="/fire/wide.webp" alt="" decoding="async" loading={priority ? "eager" : "lazy"} fetchPriority={priority ? "high" : undefined} className={fit} /></picture>
      <video ref={video} muted loop playsInline preload="none" tabIndex={-1} disablePictureInPicture className={`${fit} bg-black opacity-0 transition-opacity duration-700`} />
    </div>
  );
}
