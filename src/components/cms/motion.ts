"use client";
import { gsap, MOTION_OK, SplitText, useGSAP } from "@/lib/gsap";
import type { Motion } from "@/lib/cms/schema";

/**
 * The only animations the CMS can produce. Content is visible in the HTML; entrances are set up only for
 * sections still below the fold, so nothing flashes, and nothing runs when reduced motion is requested.
 */
export function useSectionMotion(ref: React.RefObject<HTMLElement | null>, motion: Motion) {
  const { preset, duration, delay, distance } = motion;
  useGSAP(() => {
    const el = ref.current;
    if (!el || preset === "none") return;
    const mm = gsap.matchMedia();
    mm.add(MOTION_OK, () => {
      const q = gsap.utils.selector(el);
      const items = q("[data-m]"), media = q("[data-media]"), words = q("[data-words]");
      if (preset === "parallax" && media.length) gsap.fromTo(media, { yPercent: -distance / 12 }, { yPercent: distance / 12, ease: "none", scrollTrigger: { trigger: el, start: "top bottom", end: "bottom top", scrub: true } });
      if (preset === "scroll" && words.length) {
        const split = SplitText.create(words, { type: "words" });
        gsap.fromTo(split.words, { opacity: 0.16 }, { opacity: 1, ease: "none", stagger: 0.5, scrollTrigger: { trigger: words[0], start: "top 82%", end: "bottom 45%", scrub: true } });
        return () => split.revert();
      }
      if (el.getBoundingClientRect().top < window.innerHeight * 0.92 || !items.length) return;
      const scrollTrigger = { trigger: el, start: "top 78%", once: true };
      const base = { duration, delay, scrollTrigger, stagger: 0.09, clearProps: "all" };
      if (preset === "reveal") gsap.from(items, { ...base, clipPath: "inset(0 0 100% 0)", y: distance * 0.5, ease: "expo.out" });
      else if (preset === "slide") gsap.from(items, { ...base, x: distance * 2, opacity: 0 });
      else if (preset === "scale") gsap.from(items, { ...base, scale: 0.94, opacity: 0 });
      else if (preset === "stagger") {
        const titles = q(".sec-title");
        const split = SplitText.create(titles, { type: "lines", mask: "lines" });
        gsap.from(split.lines, { yPercent: 110, duration, delay, stagger: 0.1, ease: "expo.out", scrollTrigger, onComplete: () => split.revert() });
        const rest = items.filter((i) => !titles.includes(i as HTMLElement));
        if (rest.length) gsap.from(rest, { ...base, delay: delay + 0.2, y: distance * 0.4, opacity: 0 });
      } else gsap.from(items, { ...base, y: distance * 0.5, opacity: 0 });
    });
  }, { scope: ref, dependencies: [preset, duration, delay, distance], revertOnUpdate: true });
}
