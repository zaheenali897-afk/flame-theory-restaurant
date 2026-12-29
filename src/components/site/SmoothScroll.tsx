"use client";
import { useEffect } from "react";
import Lenis from "lenis";
import { gsap, MOTION_OK, ScrollTrigger } from "@/lib/gsap";

/** Eases the wheel only. Touch, keyboard and scrollbars stay native, and scrolling is never captured. */
export function SmoothScroll() {
  useEffect(() => {
    const mm = gsap.matchMedia();
    mm.add(`${MOTION_OK} and (pointer: fine)`, () => {
      const lenis = new Lenis({ lerp: 0.12, anchors: true, autoRaf: false, prevent: (n) => Boolean(n.closest("dialog,[data-native-scroll]")) });
      lenis.on("scroll", ScrollTrigger.update);
      const tick = (t: number) => lenis.raf(t * 1000);
      gsap.ticker.add(tick);
      gsap.ticker.lagSmoothing(0);
      return () => { gsap.ticker.remove(tick); gsap.ticker.lagSmoothing(500, 33); lenis.destroy(); };
    });
    return () => mm.revert();
  }, []);
  return null;
}
