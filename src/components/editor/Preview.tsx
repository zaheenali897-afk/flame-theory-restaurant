"use client";
import { useEffect, useRef, useState } from "react";
import type { SiteData } from "@/lib/catalog";
import { cleanSection, type Section } from "@/lib/cms/schema";
import { ScrollTrigger } from "@/lib/gsap";
import { PageRenderer } from "../cms/PageRenderer";

/** Renders the draft with the live site's own components. In the editor it takes updates by message and reports clicks. */
export function Preview({ initial, data }: { initial: Section[]; data: SiteData }) {
  const [sections, setSections] = useState(initial), [selected, setSelected] = useState(""), [framed, setFramed] = useState(false), order = useRef(initial.map((s) => s.id).join());
  useEffect(() => {
    if (window.parent === window) return;
    const tell = (m: object) => window.parent.postMessage(m, window.location.origin);
    const hear = (e: MessageEvent) => {
      if (e.origin !== window.location.origin || e.source !== window.parent || e.data?.type !== "ft:draft") return;
      const next = ((e.data.sections as unknown[]) ?? []).map(cleanSection).filter((s): s is Section => s !== null);
      // Unchanged sections keep their identity, so only the edited one renders again.
      setSections((old) => next.map((s) => { const o = old.find((x) => x.id === s.id); return o && JSON.stringify(o) === JSON.stringify(s) ? o : s; }));
      setSelected(e.data.selected ?? "");
      if (e.data.reveal) requestAnimationFrame(() => document.querySelector(`[data-section="${CSS.escape(e.data.reveal)}"]`)?.scrollIntoView({ block: "start" }));
    };
    const click = (e: MouseEvent) => {
      const t = e.target as HTMLElement, sec = t.closest<HTMLElement>("[data-section]");
      e.preventDefault(); e.stopPropagation();
      if (sec) tell({ type: "ft:select", id: sec.dataset.section, field: t.closest<HTMLElement>("[data-f]")?.dataset.f ?? "" });
    };
    const stop = (e: Event) => { e.preventDefault(); e.stopPropagation(); };
    window.addEventListener("message", hear); document.addEventListener("click", click, true); document.addEventListener("submit", stop, true);
    const f = requestAnimationFrame(() => setFramed(true));
    tell({ type: "ft:ready" });
    return () => { cancelAnimationFrame(f); window.removeEventListener("message", hear); document.removeEventListener("click", click, true); document.removeEventListener("submit", stop, true); };
  }, []);
  useEffect(() => { const now = sections.map((s) => s.id + s.visible).join(); if (now !== order.current) { order.current = now; ScrollTrigger.refresh(); } }, [sections]);
  return (
    <>
      {framed && <style>{`[data-section]{cursor:pointer}[data-section]:hover{outline:2px dashed var(--cobalt);outline-offset:-2px}[data-f]:hover{outline:2px solid var(--cobalt);outline-offset:3px}${selected ? `[data-section="${selected.replace(/[^\w-]/g, "")}"]{outline:3px solid var(--cobalt)!important;outline-offset:-3px}` : ""}`}</style>}
      <PageRenderer sections={sections.filter((s) => s.visible)} data={data} />
    </>
  );
}
