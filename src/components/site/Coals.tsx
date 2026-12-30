"use client";
import { useEffect, useRef } from "react";

/** Filmed charcoal, laid over the photograph it stands in for. The photograph stays for reduced motion, data saving, or if the film cannot play. */
export function Coals() {
  const video = useRef<HTMLVideoElement>(null);
  useEffect(() => {
    const v = video.current!, saving = (navigator as Navigator & { connection?: { saveData?: boolean } }).connection?.saveData;
    if (matchMedia("(prefers-reduced-motion: reduce)").matches || saving) return;
    const show = () => { v.style.opacity = "1"; };
    const io = new IntersectionObserver(([e]) => { if (e.isIntersecting) v.play().catch(() => {}); else v.pause(); }, { rootMargin: "40%" });
    v.addEventListener("playing", show); io.observe(v);
    return () => { io.disconnect(); v.removeEventListener("playing", show); v.pause(); };
  }, []);
  return (
    <video ref={video} aria-hidden muted loop playsInline preload="none" tabIndex={-1} disablePictureInPicture className="pointer-events-none absolute inset-0 h-full w-full bg-black object-cover opacity-0 transition-opacity duration-1000">
      <source src="/fire/coals.webm" type="video/webm" /><source src="/fire/coals.mp4" type="video/mp4" />
    </video>
  );
}
