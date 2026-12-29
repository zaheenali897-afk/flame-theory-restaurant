"use client";
import Link from "next/link";
import { useRouter } from "next/navigation";
import { useCallback, useEffect, useMemo, useRef, useState, useTransition } from "react";
import { MOTION_PRESETS, newSection, sectionDef, SECTIONS, type Device, type Section, type SectionType } from "@/lib/cms/schema";
import type { Result } from "@/lib/action";
import { listRevisions, publishPage, restoreRevision, revertDraft, saveDraft, savePageDetails } from "@/server/actions/pages";
import { FieldInput } from "./fields";
import { StylePanel } from "./StylePanel";

type Draft = { id: string; slug: string; title: string; description: string; path: string; sections: Section[]; published: { number: number; at: string } | null; dirty: boolean };
type Rev = { id: string; number: number; label: string; at: string; by: string; live: boolean };
const WIDTH = { base: 1440, tablet: 820, mobile: 390 } as const, DEVICE = { base: "Desktop", tablet: "Tablet", mobile: "Phone" } as const;
const MOTION = { none: "None", fade: "Fade", reveal: "Reveal", slide: "Slide", scale: "Scale", parallax: "Parallax", scroll: "Fill with scroll", stagger: "Lines, one by one" };
const name = (s: Section) => s.name || SECTIONS[s.type].label;

export function Editor({ draft, pages, products, brand }: { draft: Draft; pages: { slug: string; title: string }[]; products: { id: string; name: string }[]; brand: string[] }) {
  const router = useRouter(), frame = useRef<HTMLIFrameElement>(null), stage = useRef<HTMLDivElement>(null), inspector = useRef<HTMLDivElement>(null);
  const [hist, setHist] = useState({ list: [draft.sections], at: 0 }), sections = hist.list[hist.at];
  const [saved, setSaved] = useState(JSON.stringify(draft.sections)), [live, setLive] = useState({ published: draft.published, dirty: draft.dirty });
  const [sel, setSel] = useState(draft.sections[0]?.id ?? ""), [tab, setTab] = useState<"content" | "style" | "motion">("content"), [device, setDevice] = useState<Device>("base"), [side, setSide] = useState<"sections" | "history" | "page">("sections"), [adding, setAdding] = useState(false);
  const [msg, setMsg] = useState<{ ok: boolean; text: string } | null>(null), [busy, start] = useTransition(), [revs, setRevs] = useState<Rev[] | null>(null), [box, setBox] = useState({ w: 900, h: 700 }), [ready, setReady] = useState(false), [meta, setMeta] = useState({ title: draft.title, description: draft.description });
  const ask = useRef<HTMLDialogElement>(null), [question, setQuestion] = useState<{ text: string; yes: string; go: () => void } | null>(null), burst = useRef({ key: "", at: 0 });
  const unsaved = JSON.stringify(sections) !== saved, current = sections.find((s) => s.id === sel);

  /** Quick edits to the same control join into one undo step. */
  const commit = useCallback((next: Section[], key = "") => {
    const now = Date.now(), join = key !== "" && burst.current.key === key && now - burst.current.at < 900; burst.current = { key, at: now };
    setHist((h) => { const base = h.list.slice(0, join ? h.at : h.at + 1), list = [...(base.length ? base : [h.list[0]]), next].slice(-80); return { list, at: list.length - 1 }; }); setMsg(null);
  }, []);
  const patch = (x: Partial<Section>, key: string) => current && commit(sections.map((s) => (s.id === current.id ? { ...s, ...x } : s)), `${current.id}.${key}`);
  const step = useCallback((d: number) => { burst.current.key = ""; setHist((h) => ({ ...h, at: Math.min(h.list.length - 1, Math.max(0, h.at + d)) })); }, []);

  const post = useCallback((reveal?: string) => frame.current?.contentWindow?.postMessage({ type: "ft:draft", sections, selected: sel, reveal }, window.location.origin), [sections, sel]);
  useEffect(() => { if (ready) post(); }, [ready, post]);
  useEffect(() => {
    const hear = (e: MessageEvent) => {
      if (e.origin !== window.location.origin || e.source !== frame.current?.contentWindow) return;
      if (e.data?.type === "ft:ready") setReady(true);
      if (e.data?.type === "ft:select" && typeof e.data.id === "string") {
        setSel(e.data.id); setTab("content"); setSide("sections"); const f = String(e.data.field ?? "");
        setTimeout(() => { const el = f && inspector.current?.querySelector<HTMLElement>(`[data-field="${CSS.escape(f)}"]`); if (el) { el.scrollIntoView({ block: "center" }); el.querySelector<HTMLElement>("input,textarea,select,button")?.focus({ preventScroll: true }); } }, 60);
      }
    };
    window.addEventListener("message", hear);
    // The frame may have said "ready" before this listener existed.
    const t = setTimeout(() => setReady(true), 1500);
    return () => { window.removeEventListener("message", hear); clearTimeout(t); };
  }, []);
  useEffect(() => { const o = new ResizeObserver(([e]) => setBox({ w: e.contentRect.width, h: e.contentRect.height })); if (stage.current) o.observe(stage.current); return () => o.disconnect(); }, []);
  useEffect(() => { if (!unsaved) return; const f = (e: BeforeUnloadEvent) => e.preventDefault(); window.addEventListener("beforeunload", f); return () => window.removeEventListener("beforeunload", f); }, [unsaved]);

  const confirm = (text: string, yes: string, go: () => void) => { setQuestion({ text, yes, go }); ask.current?.showModal(); };
  const act = useCallback((fn: () => Promise<Result<Draft>>, replace: boolean) => start(async () => {
    const r = await fn().catch((): Result<Draft> => ({ ok: false, error: "We could not reach the server. Your edits are still here." }));
    setMsg({ ok: r.ok, text: r.ok ? r.message ?? "Done." : r.error });
    if (!r.ok) return;
    setLive({ published: r.data.published, dirty: r.data.dirty }); setRevs(null);
    if (replace) { setHist({ list: [r.data.sections], at: 0 }); setSaved(JSON.stringify(r.data.sections)); setSel(r.data.sections[0]?.id ?? ""); }
  }), []);
  const save = useCallback(() => { const sent = sections; act(async () => { const r = await saveDraft(draft.id, sent); if (r.ok) setSaved(JSON.stringify(sent)); return r; }, false); }, [act, draft.id, sections]);
  const publish = () => { const sent = sections; act(async () => { const r = await publishPage(draft.id, sent); if (r.ok) setSaved(JSON.stringify(sent)); return r; }, false); };
  useEffect(() => {
    const key = (e: KeyboardEvent) => { if (!(e.metaKey || e.ctrlKey)) return; const k = e.key.toLowerCase(); if (k === "s") { e.preventDefault(); save(); } else if (k === "z" && !(e.target as HTMLElement).closest("input,textarea")) { e.preventDefault(); step(e.shiftKey ? 1 : -1); } };
    window.addEventListener("keydown", key); return () => window.removeEventListener("keydown", key);
  }, [save, step]);
  useEffect(() => { if (side !== "history" || revs) return; let on = true; void listRevisions(draft.id).then((r) => { if (on && r.ok) setRevs(r.data); }); return () => { on = false; }; }, [side, revs, draft.id]);

  const move = (i: number, to: number) => { if (to < 0 || to >= sections.length || i === to) return; const n = [...sections], [x] = n.splice(i, 1); n.splice(to, 0, x); commit(n); };
  const add = (t: SectionType) => { const s = newSection(t, crypto.randomUUID()), i = sections.findIndex((x) => x.id === sel), n = [...sections]; n.splice(i < 0 ? n.length : i + 1, 0, s); commit(n); setSel(s.id); setTab("content"); setAdding(false); setTimeout(() => frame.current?.contentWindow?.postMessage({ type: "ft:draft", sections: n, selected: s.id, reveal: s.id }, window.location.origin), 80); };
  const duplicate = (i: number) => { const c = { ...structuredClone(sections[i]), id: crypto.randomUUID() }, n = [...sections]; n.splice(i + 1, 0, c); commit(n); setSel(c.id); };
  const remove = (i: number) => { const n = sections.filter((_, k) => k !== i); commit(n); setSel(n[Math.min(i, n.length - 1)]?.id ?? ""); };
  const choose = (id: string) => { setSel(id); post(id); };
  const [drag, setDrag] = useState<number | null>(null);

  const scale = Math.min(1, box.w / WIDTH[device]), inherited = useMemo(() => (current ? { ...current.styles.base, ...(device === "mobile" ? current.styles.tablet : {}) } : {}), [current, device]);
  const seg = "px-3 min-h-10 font-semibold rounded-[3px] aria-pressed:bg-obsidian aria-pressed:text-ivory hover:bg-(--hover) aria-pressed:hover:bg-obsidian", tiny = "grid h-8 w-8 shrink-0 place-items-center rounded-[3px] hover:bg-ivory hover:text-obsidian disabled:opacity-30";
  const state = unsaved ? "Not saved" : !live.published ? "Draft, never published" : live.dirty ? "Draft saved, not published" : `Live, version ${live.published.number}`;
  return (
    <div className="admin flex min-h-dvh flex-col lg:h-dvh">
      <header className="flex flex-wrap items-center gap-2 border-b border-(--line) px-4 py-2.5">
        <Link href="/admin/pages" className="btn btn-line btn-sm" onClick={(e) => { if (unsaved) { e.preventDefault(); confirm("Leave without saving your edits?", "Leave", () => router.push("/admin/pages")); } }}>Back</Link>
        <select aria-label="Page" className="input !w-48 font-bold" value={draft.slug} onChange={(e) => { const go = () => router.push(`/admin/editor/${e.target.value}`); if (unsaved) confirm("Switch page without saving your edits?", "Switch page", go); else go(); }}>{pages.map((p) => <option key={p.slug} value={p.slug}>{p.title}</option>)}</select>
        <span data-state className="px-1">{state}</span><p role="status" className={`font-semibold ${msg && !msg.ok ? "field-error" : ""}`}>{msg?.text}</p>
        <div className="ml-auto flex flex-wrap items-center gap-1.5"><button type="button" className={seg} disabled={!hist.at} onClick={() => step(-1)}>Undo</button><button type="button" className={seg} disabled={hist.at === hist.list.length - 1} onClick={() => step(1)}>Redo</button>
          <div role="group" aria-label="Device" className="mx-1 flex rounded-[3px] border border-(--line)">{(Object.keys(DEVICE) as Device[]).map((d) => <button key={d} type="button" className={seg} aria-pressed={device === d} onClick={() => setDevice(d)}>{DEVICE[d]}</button>)}</div>
          <button type="button" className="btn btn-line btn-sm" onClick={() => { if (unsaved) save(); window.open(`/preview/${draft.slug}`, "_blank", "noopener"); }}>Preview</button><button type="button" className="btn btn-dark btn-sm" disabled={busy || !unsaved} onClick={save}>Save draft</button><button type="button" className="btn btn-sm" disabled={busy || (!unsaved && !live.dirty)} onClick={publish}>Publish</button></div>
      </header>
      <div className="grid min-h-0 flex-1 lg:grid-cols-[17rem_minmax(0,1fr)_20rem]">
        <aside aria-label="Structure" className="on-dark flex min-h-0 flex-col bg-obsidian text-ivory max-lg:max-h-[50dvh]">
          <div className="flex gap-1 p-2">{(["sections", "history", "page"] as const).map((t) => <button key={t} type="button" aria-pressed={side === t} onClick={() => setSide(t)} className="min-h-10 flex-1 rounded-[3px] font-semibold capitalize aria-pressed:bg-ivory aria-pressed:text-obsidian">{t}</button>)}</div>
          <div className="min-h-0 flex-1 overflow-y-auto p-2">
            {side === "sections" && <><ol aria-label="Sections">{sections.map((s, i) => (
              <li key={s.id} draggable onDragStart={(e) => { setDrag(i); e.dataTransfer.effectAllowed = "move"; }} onDragOver={(e) => e.preventDefault()} onDrop={(e) => { e.preventDefault(); if (drag !== null) move(drag, i); setDrag(null); }} onDragEnd={() => setDrag(null)} className={`mb-1 rounded-[3px] ${sel === s.id ? "bg-ivory/15" : ""} ${drag === i ? "opacity-40" : ""}`}>
                <button type="button" onClick={() => choose(s.id)} aria-current={sel === s.id} className={`w-full cursor-grab px-3 py-2 text-left font-semibold ${s.visible ? "" : "opacity-60"}`}>{name(s)}{!s.visible && " (hidden)"}</button>
                {sel === s.id && <div className="flex px-1.5 pb-1.5"><button type="button" className={tiny} aria-label="Move up" disabled={!i} onClick={() => move(i, i - 1)}>↑</button><button type="button" className={tiny} aria-label="Move down" disabled={i === sections.length - 1} onClick={() => move(i, i + 1)}>↓</button><button type="button" className={`${tiny} !w-auto px-2`} onClick={() => patch({ visible: !s.visible }, "")}>{s.visible ? "Hide" : "Show"}</button><button type="button" className={`${tiny} !w-auto px-2`} onClick={() => duplicate(i)}>Copy</button><button type="button" className={`${tiny} !w-auto px-2`} onClick={() => remove(i)}>Delete</button></div>}</li>))}</ol>
              <button type="button" className="btn btn-sm mt-3 w-full" aria-expanded={adding} onClick={() => setAdding(!adding)}>{adding ? "Close list" : "Add section"}</button>
              {adding && <ul className="mt-2 grid gap-1">{(Object.keys(SECTIONS) as SectionType[]).map((t) => <li key={t}><button type="button" onClick={() => add(t)} className="w-full rounded-[3px] px-3 py-2 text-left hover:bg-ivory hover:text-obsidian"><strong>{SECTIONS[t].label}</strong><br /><span className="text-sm">{SECTIONS[t].about}</span></button></li>)}</ul>}</>}
            {side === "history" && <div className="grid gap-2 px-1"><button type="button" className="btn btn-light btn-sm" disabled={busy || !live.published || (!live.dirty && !unsaved)} onClick={() => confirm("Throw away everything since the last publish?", "Throw away edits", () => act(() => revertDraft(draft.id), true))}>Go back to live version</button><ol className="mt-2 grid gap-2">{revs?.map((r) => <li key={r.id} className="border-t border-(--line) pt-2"><strong>Version {r.number}{r.live && ", live"}</strong><br /><span className="text-sm">{new Date(r.at).toLocaleString()}, {r.by}</span><br /><button type="button" className="link text-sm font-semibold" disabled={busy} onClick={() => confirm(`Load version ${r.number} into the draft? This replaces your current draft.`, "Load version", () => act(() => restoreRevision(draft.id, r.id), true))}>Load into draft</button></li>)}</ol>{!revs && <p>Loading versions.</p>}{revs?.length === 0 && <p>Nothing published yet.</p>}</div>}
            {side === "page" && <form className="grid gap-4 px-1" onSubmit={(e) => { e.preventDefault(); start(async () => { const r = await savePageDetails(draft.id, meta.title, meta.description); setMsg({ ok: r.ok, text: r.ok ? r.message ?? "" : r.error }); router.refresh(); }); }}><p>Address: {draft.path}</p><label className="field"><span>Title</span><input className="input" value={meta.title} maxLength={80} onChange={(e) => setMeta({ ...meta, title: e.target.value })} /></label><label className="field"><span>Description for search engines</span><textarea className="input" value={meta.description} maxLength={300} onChange={(e) => setMeta({ ...meta, description: e.target.value })} /></label><button className="btn btn-light btn-sm" disabled={busy}>Save details</button></form>}
          </div>
        </aside>
        <div ref={stage} className="relative min-h-[60dvh] overflow-hidden bg-charcoal/15">
          <iframe ref={frame} title={`${draft.title} preview`} src={`/preview/${draft.slug}`} className="absolute left-1/2 top-0 origin-top bg-obsidian" style={{ width: WIDTH[device], height: box.h / scale, transform: `translateX(-50%) scale(${scale})` }} />
        </div>
        <aside ref={inspector} aria-label="Inspector" className="min-h-0 overflow-y-auto border-l border-(--line) p-4">
          {current ? <>
            <label className="field mb-4"><span>Section name</span><input className="input" value={current.name} maxLength={80} placeholder={SECTIONS[current.type].label} onChange={(e) => patch({ name: e.target.value }, "name")} /></label>
            <div role="group" aria-label="Inspector tab" className="mb-4 flex rounded-[3px] border border-(--line)">{(["content", "style", "motion"] as const).map((t) => <button key={t} type="button" aria-pressed={tab === t} onClick={() => setTab(t)} className={`${seg} flex-1 capitalize`}>{t}</button>)}</div>
            {tab === "content" && <div className="grid gap-5">{sectionDef(current.type).fields.length ? sectionDef(current.type).fields.map((f) => <FieldInput key={`${current.id}${f.key}`} f={f} products={products} value={current.content[f.key]} onChange={(v) => patch({ content: { ...current.content, [f.key]: v } }, f.key)} onAlt={(alt) => { if (alt) patch({ content: { ...current.content, [f.key]: current.content[f.key], alt } }, "alt"); }} />) : <p>This section shows the live menu. Change dishes under Dishes.</p>}</div>}
            {tab === "style" && <><p className="mb-3">{device === "base" ? "These settings apply everywhere. Choose Tablet or Phone above to change one device." : `Changes apply to ${device === "tablet" ? "tablets and phones" : "phones"} only.`}</p><StylePanel key={current.id + device} device={device} set={current.styles[device] ?? {}} inherited={inherited} brand={brand} onChange={(x) => patch({ styles: { ...current.styles, [device]: x } }, `style.${device}`)} /></>}
            {tab === "motion" && <div className="grid gap-5"><fieldset><legend className="mb-2 font-semibold">Animation</legend><div className="grid grid-cols-2 gap-1.5">{MOTION_PRESETS.map((p) => <button key={p} type="button" className="chip !min-h-10 !px-3" aria-pressed={current.motion.preset === p} onClick={() => patch({ motion: { ...current.motion, preset: p } }, "")}>{MOTION[p]}</button>)}</div></fieldset>{([["duration", "Duration", 0.2, 2.5, 0.1, " s"], ["delay", "Delay", 0, 1.5, 0.1, " s"], ["distance", "Distance", 0, 200, 4, " px"]] as const).map(([k, l, min, max, st, u]) => <label key={k} className="grid gap-1 font-semibold"><span className="flex justify-between">{l}<span className="font-normal tabular-nums">{current.motion[k]}{u}</span></span><input type="range" min={min} max={max} step={st} value={current.motion[k]} className="accent-(--burnt)" onChange={(e) => patch({ motion: { ...current.motion, [k]: Number(e.target.value) } }, k)} /></label>)}<p>Visitors who ask their device for less motion see no animation.</p>{(current.type === "hero" || current.type === "process") && <p>This section has its own scroll animation, so these settings do not change it.</p>}</div>}
          </> : <p>Choose a section, or add one.</p>}
        </aside>
      </div>
      <dialog ref={ask} aria-label={question?.text} className="m-auto w-[min(26rem,92vw)] rounded-[3px] bg-surface p-7 text-ink"><p className="text-2xl font-extrabold leading-tight">{question?.text}</p><div className="mt-6 flex gap-3"><button type="button" className="btn btn-sm" onClick={() => { ask.current?.close(); question?.go(); }}>{question?.yes}</button><button type="button" className="btn btn-line btn-sm" onClick={() => ask.current?.close()}>Go back</button></div></dialog>
    </div>
  );
}
