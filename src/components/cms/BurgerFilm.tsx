"use client";
import { useEffect, useRef } from "react";
import type { FlameHandle } from "../site/Flame";
import LAYOUT from "./burger-layout.json";

/** `play` runs from 0 to 1 with the scroll; `notes` are pinned to the layers they describe. */
export type HeroState = { play: number; notes: (HTMLElement | null)[] };

// The film: frames 0 to REST are the closed burger swaying, REST to the end lift it apart and put it back.
// The slow sway has four frames per position, the scrolled part two (art/film.py).
const REST = 56, LAST = 186;
const position = (f: number) => (f < REST ? f / 4 : 14 + (f - REST) / 2);
const STILL = 102;
type Pair = { key: ImageBitmap; fire: ImageBitmap };

/**
 * Plays a path-traced film of the burger on a canvas, in step with the scroll.
 * Every frame exists twice: under studio light, and lit by the fire alone. The second is added on top at the brightness the
 * filmed flames have at that instant, which is what makes the food look as if it stands in front of them.
 */
export default function BurgerFilm({ state, flame, still, active, onReady, onFail }: { state: React.RefObject<HeroState>; flame: React.RefObject<FlameHandle>; still: boolean; active: boolean; onReady: () => void; onFail: () => void }) {
  const canvas = useRef<HTMLCanvasElement>(null), front = useRef<HTMLCanvasElement>(null), run = useRef(active);
  const wake = useRef<() => void>(() => {});
  useEffect(() => { run.current = active; if (active) wake.current(); }, [active]);

  useEffect(() => {
    const el = canvas.current!, ctx = el.getContext("2d"), lick = front.current!.getContext("2d", { alpha: false });
    if (!ctx || !lick) return onFail();
    const small = matchMedia("(max-width: 767px)").matches, net = (navigator as Navigator & { connection?: { saveData?: boolean; effectiveType?: string } }).connection, slow = Boolean(net?.saveData || (net?.effectiveType && net.effectiveType !== "4g"));
    const light = small || slow, dir = light ? "s" : "l", step = light ? 2 : 1, reach = light ? 5 : 9;
    const files = new Map<number, [Blob, Blob]>(), open = new Map<number, Pair>(), opening = new Set<number>();
    let live = true, raf = 0, at = still ? REST : REST - 8, last = 0, started = false, since = 0, drawn = "";
    const abort = new AbortController();
    const snap = (f: number) => Math.round(f / step) * step;

    // Each part of the film is one file, read as it arrives (layout: art/film.py). Hundreds of single pictures would be slow,
    // and could look like an attack to the host when several visitors share an address.
    const load = async (part: string, tries = 2): Promise<void> => {
      try {
        const res = await fetch(`/burger/${part}-${dir}.bin`, { signal: abort.signal }); if (!res.ok || !res.body) throw new Error(String(res.status));
        const reader = res.body.getReader(); let buf = new Uint8Array(1 << 16), end = 0, pos = 0, index: number[][] | null = null, i = 0;
        for (;;) {
          const { done, value } = await reader.read(); if (done) break;
          if (end + value.length > buf.length) { const bigger = new Uint8Array(Math.max(buf.length * 2, end + value.length)); bigger.set(buf.subarray(0, end)); buf = bigger; }
          buf.set(value, end); end += value.length;
          if (!index && end >= 4) { const n = new DataView(buf.buffer).getUint32(0, true); if (end >= 4 + n) { index = JSON.parse(new TextDecoder().decode(buf.subarray(4, 4 + n))) as number[][]; pos = 4 + n; } }
          while (index && i < index.length && end >= pos + index[i][1] + index[i][2]) {
            const [f, k, l] = index[i++], cut = (n: number) => new Blob([buf.slice(pos, (pos += n))], { type: "image/webp" });
            files.set(f, [cut(k), cut(l)]);
          }
        }
        if (!index || i < index.length) throw new Error("cut short");
      } catch (e) {
        if (!live) return; if (tries < 1) throw e;
        await new Promise((r) => setTimeout(r, 1500)); return load(part, tries - 1);
      }
    };
    const decode = async (f: number) => {
      const file = files.get(f); if (!file || open.has(f) || opening.has(f)) return;
      opening.add(f);
      try {
        const [key, fire] = await Promise.all([createImageBitmap(file[0]), createImageBitmap(file[1])]);
        if (!live || Math.abs(f - at) > (reach + 3) * step * 3) { key.close(); fire.close(); } else open.set(f, { key, fire });
      } catch { /* the nearest finished frame stands in */ } finally { opening.delete(f); }
    };
    // Compressed frames stay in memory; only the few around the current position are kept decoded.
    const tend = () => {
      const c = snap(at);
      for (let d = 0; d <= reach; d++) for (const f of [c + d * step, c - d * step]) if (f >= 0 && f <= LAST && opening.size < 6) void decode(f);
      for (const [f, p] of open) if (Math.abs(f - c) > (reach + 2) * step && open.size > 3) { p.key.close(); p.fire.close(); open.delete(f); }
    };
    const near = (f: number) => { let best = -1; for (const k of open.keys()) if (best < 0 || Math.abs(k - f) < Math.abs(best - f)) best = k; return best; };

    const size = () => {
      const r = el.getBoundingClientRect(), dpr = Math.min(devicePixelRatio || 1, small ? 2 : 1.75);
      el.width = Math.round(r.width * dpr); el.height = Math.round(r.height * dpr); ctx.imageSmoothingQuality = "high"; drawn = "";
    };
    const ro = new ResizeObserver(size); ro.observe(el);

    const paint = (now: number) => {
      const lo = snap(Math.floor(at / step) * step), t = (at - lo) / step;
      let a = lo, b = lo + step, mix = t;
      if (!open.has(a) || !open.has(b)) { a = b = near(at); mix = 0; }
      const A = open.get(a), B = open.get(b); if (!A || !B) return false;
      const lit = still ? 0.55 : 0.34 + flame.current.light * 0.5 * (0.7 + flame.current.heat * 0.5) + Math.sin(now * 0.021) * Math.sin(now * 0.0083) * 0.05;
      const sig = `${a}|${b}|${mix.toFixed(2)}|${lit.toFixed(2)}`; if (sig === drawn) return true; drawn = sig;
      const W = el.width, H = el.height, ih = Math.min(H, W * 1.25), iw = ih / 1.25, x = (W - iw) / 2, y = (H - ih) / 2;
      ctx.globalCompositeOperation = "source-over"; ctx.globalAlpha = 1; ctx.clearRect(0, 0, W, H);
      // A true cross-fade of two transparent pictures: each is added at its own weight.
      ctx.globalCompositeOperation = "lighter";
      ctx.globalAlpha = 1 - mix; ctx.drawImage(A.key, x, y, iw, ih); if (mix > 0.01) { ctx.globalAlpha = mix; ctx.drawImage(B.key, x, y, iw, ih); }
      // "screen" keeps the outline crisp: adding the alpha a second time would thicken it.
      ctx.globalCompositeOperation = "screen"; ctx.globalAlpha = Math.min(1, lit) * (1 - mix); ctx.drawImage(A.fire, x, y, iw, ih); if (mix > 0.01) { ctx.globalAlpha = Math.min(1, lit) * mix; ctx.drawImage(B.fire, x, y, iw, ih); }
      return true;
    };
    // A few flames pass in front, soft because they are nearer than the lens is focused.
    const licks = () => {
      const v = flame.current.video; if (!v || v.readyState < 2 || small) return;
      const c = lick.canvas, h = v.videoHeight * 0.3; lick.setTransform(-1, 0, 0, 1, c.width, 0); lick.drawImage(v, 0, v.videoHeight - h, v.videoWidth, h, 0, 0, c.width, c.height);
    };
    const pin = () => {
      const w = el.clientWidth, h = el.clientHeight, ih = Math.min(h, w * 1.25), iw = ih / 1.25, x0 = el.offsetLeft + (w - iw) / 2, y0 = el.offsetTop + (h - ih) / 2;
      const p = position(at), i = Math.min(LAYOUT.length - 1, Math.floor(p)), j = Math.min(LAYOUT.length - 1, i + 1), t = p - i;
      state.current.notes.forEach((n, k) => { const A = LAYOUT[i]?.[k], B = LAYOUT[j]?.[k]; if (!n || !A || !B) return; const side = k % 2 ? 2 : 1, q = (s: number) => A[s] + (B[s] - A[s]) * t; n.style.transform = `translate3d(${(x0 + q(side) * iw).toFixed(1)}px, ${(y0 + q(0) * ih).toFixed(1)}px, 0)`; });
    };
    const tick = (now: number) => {
      raf = 0; if (!live) return;
      const dt = Math.min(0.05, (now - last) / 1000 || 0.016); last = now;
      if (still) at = STILL;
      else {
        const p = state.current.play;
        // At rest it breathes: a slow sway through the closed frames. The first scroll carries on from wherever the sway is.
        if (p <= 0.004 && at <= REST + 0.6) { if (!since) since = now; const T = (now - since) / 1000, home = REST / 2 + (REST / 2) * Math.cos((T * Math.PI * 2) / 11); at += (home - at) * (1 - Math.exp(-dt * Math.min(3, T))); }
        else { since = 0; const goal = REST + p * (LAST - REST); at += (goal - at) * (1 - Math.exp(-dt * 9)); if (Math.abs(goal - at) < 0.02) at = goal; }
        at = Math.max(0, Math.min(LAST, at));
      }
      tend(); const ok = paint(now); pin(); if (!still) licks();
      if (ok && !started) { started = true; onReady(); if (!still) void load("coarse").catch(() => {}); }
      if (started && !full && state.current.play > 0.004) { full = true; void load("fine").catch(() => {}); }
      if (run.current && (!still || !ok)) raf = requestAnimationFrame(tick);
    };
    wake.current = () => { if (!raf && live) { last = performance.now(); raf = requestAnimationFrame(tick); } };
    // A coarse set arrives at once, so a fast scroll always has frames to show. The rest follows the first scroll,
    // which keeps the page light for people who never scroll.
    let full = false;
    load(still ? "still" : "sway").catch(() => { if (live && !started) onFail(); });
    size(); wake.current();
    return () => { live = false; abort.abort(); cancelAnimationFrame(raf); ro.disconnect(); for (const p of open.values()) { p.key.close(); p.fire.close(); } open.clear(); };
  }, [state, flame, still, onReady, onFail]);

  return (
    <>
      <canvas ref={canvas} data-film aria-hidden className="absolute inset-x-0 bottom-0 top-[max(var(--header),4svh)] mx-auto h-[calc(100%-max(var(--header),4svh))] w-full upright:bottom-auto upright:top-[calc(var(--word)-var(--fh)*0.19)] upright:h-(--fh) [--fh:max(15rem,calc((100svh-15rem-var(--word))*1.4))] [--word:calc(var(--header)+1vh+1rem+1.6*clamp(4.6rem,19.5vw,24rem))]" />
      <canvas ref={front} width={480} height={150} aria-hidden className="pointer-events-none absolute inset-x-0 bottom-0 h-[24svh] w-full opacity-70 mix-blend-screen blur-[3px] [mask-image:linear-gradient(transparent,#000_70%)] max-md:hidden" />
    </>
  );
}
