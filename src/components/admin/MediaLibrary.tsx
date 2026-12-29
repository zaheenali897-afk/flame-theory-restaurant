"use client";
import { useCallback, useEffect, useRef, useState } from "react";
import { deleteMedia, getMediaUsage, replaceMedia, saveMedia } from "@/server/actions/admin";
import { src } from "@/lib/image";
import { ActionButton } from "../site/ActionButton";

export type MediaItem = { id: string; url: string; name: string; alt: string; folder: string; width: number; height: number; bytes: number; storage: string };
type Listing = { items: MediaItem[]; folders: { name: string; count: number }[] };
const kb = (n: number) => (n > 1e6 ? `${(n / 1e6).toFixed(1)} MB` : `${Math.round(n / 1e3)} KB`);

/** One library, two uses: with `onPick` it selects an image, without it it manages them. */
export function MediaLibrary({ onPick }: { onPick?: (m: MediaItem) => void }) {
  const [data, setData] = useState<Listing | null>(null), [q, setQ] = useState(""), [folder, setFolder] = useState(""), [open, setOpen] = useState<MediaItem | null>(null), [note, setNote] = useState(""), [busy, setBusy] = useState(false), [drag, setDrag] = useState(false), [more, setMore] = useState(false);
  const file = useRef<HTMLInputElement>(null), seq = useRef(0);
  const load = useCallback(async (skip = 0) => {
    const n = ++seq.current, r = await fetch(`/api/admin/media?${new URLSearchParams({ q, folder, skip: String(skip) })}`).catch(() => null), d = await r?.json().catch(() => null);
    if (n !== seq.current) return;
    if (!r?.ok) return setNote(d?.error ?? "The image library did not load. Try again.");
    setMore(d.items.length === 60); setData((old) => (skip && old ? { ...d, items: [...old.items, ...d.items] } : d));
  }, [q, folder]);
  useEffect(() => { const t = setTimeout(() => void load(), 200); return () => clearTimeout(t); }, [load]);
  const upload = async (files: FileList | null) => {
    if (!files?.length) return;
    setBusy(true); let good = 0, last: MediaItem | null = null; const bad: string[] = [];
    for (const f of files) {
      if (f.size > 4 * 1024 * 1024) { bad.push(`${f.name} is over 4 MB.`); continue; }
      const body = new FormData(); body.set("file", f); body.set("folder", folder || "General");
      const r = await fetch("/api/admin/media", { method: "POST", body }).catch(() => null), d = await r?.json().catch(() => null);
      if (r?.ok) { good++; last = d.item; } else bad.push(`${f.name}: ${d?.error ?? "upload failed."}`);
    }
    setBusy(false); setNote([good && `${good} uploaded.`, ...bad].filter(Boolean).join(" ")); if (file.current) file.current.value = ""; await load();
    if (last && onPick && good === 1 && !bad.length) onPick(last);
  };
  return (
    <div onDragOver={(e) => { e.preventDefault(); setDrag(true); }} onDragLeave={() => setDrag(false)} onDrop={(e) => { e.preventDefault(); setDrag(false); void upload(e.dataTransfer.files); }} className={drag ? "outline-3 outline-offset-4 outline-(--focus)" : ""}>
      <div className="mb-4 flex flex-wrap gap-2"><input type="search" className="input max-w-72" aria-label="Search images" placeholder="Search images" value={q} onChange={(e) => setQ(e.target.value)} />
        <select className="input !w-52" aria-label="Folder" value={folder} onChange={(e) => setFolder(e.target.value)}><option value="">All folders</option>{data?.folders.map((f) => <option key={f.name} value={f.name}>{f.name} ({f.count})</option>)}</select>
        <label className="btn btn-sm has-[:focus-visible]:outline-3 has-[:focus-visible]:outline-(--focus)">{busy ? "Uploading" : "Upload images"}<input ref={file} type="file" multiple disabled={busy} accept="image/jpeg,image/png,image/webp,image/avif" className="sr-only" onChange={(e) => void upload(e.target.files)} /></label></div>
      <p role="status" className="mb-3 font-semibold empty:hidden">{note}</p>
      <div className={open && !onPick ? "grid items-start gap-6 lg:grid-cols-[1fr_20rem]" : ""}>
        {data && !data.items.length ? <p className="panel">No images match. Drop files here to upload them.</p> : <ul className="grid grid-cols-[repeat(auto-fill,minmax(8.5rem,1fr))] gap-3">{data?.items.map((m) => <li key={m.id}><button type="button" onClick={() => (onPick ? onPick(m) : setOpen(m))} aria-pressed={open?.id === m.id} className="block w-full text-left aria-pressed:outline-3 aria-pressed:outline-(--focus)"><img src={src(m.url, 480)} alt={m.alt} loading="lazy" className="aspect-square w-full rounded-[3px] bg-(--hover) object-cover" /><span className="mt-1 block truncate text-sm font-semibold">{m.name}</span></button></li>)}</ul>}
        {open && !onPick && <Details key={open.id} m={open} folders={data?.folders.map((f) => f.name) ?? []} onChange={() => { setOpen(null); void load(); }} />}
      </div>
      {more && <button type="button" className="btn btn-line btn-sm mt-5" onClick={() => void load(data?.items.length)}>Show more</button>}
    </div>
  );
}

function Details({ m, folders, onChange }: { m: MediaItem; folders: string[]; onChange: () => void }) {
  const [d, setD] = useState({ name: m.name, alt: m.alt, folder: m.folder }), [used, setUsed] = useState<string[] | null>(null), [file, setFile] = useState<File | null>(null);
  useEffect(() => { let on = true; void getMediaUsage(m.id).then((r) => { if (on && r.ok) setUsed(r.data); }); return () => { on = false; }; }, [m.id]);
  return (
    <aside className="panel grid gap-4 lg:sticky lg:top-6"><img src={src(m.url)} alt={m.alt} className="max-h-72 w-full object-contain" /><p className="text-sm">{m.width} by {m.height}, {kb(m.bytes)} in three sizes</p>
      <label className="field"><span>Name</span><input className="input" value={d.name} onChange={(e) => setD({ ...d, name: e.target.value })} /></label><label className="field"><span>Description</span><textarea className="input" value={d.alt} maxLength={200} onChange={(e) => setD({ ...d, alt: e.target.value })} /></label><label className="field"><span>Folder</span><input className="input" list="folders" value={d.folder} onChange={(e) => setD({ ...d, folder: e.target.value })} /><datalist id="folders">{folders.map((f) => <option key={f} value={f} />)}</datalist></label>
      <ActionButton action={() => saveMedia(m.id, d)} onDone={onChange}>Save details</ActionButton>
      <div><h2 className="!text-base">Used in</h2>{used === null ? <p>Checking.</p> : used.length ? <ul className="list-disc pl-5">{used.map((u) => <li key={u}>{u}</li>)}</ul> : <p>Nowhere yet.</p>}</div>
      <label className="field"><span>Replace everywhere it is used</span><input type="file" className="input" accept="image/jpeg,image/png,image/webp,image/avif" onChange={(e) => setFile(e.target.files?.[0] ?? null)} /></label>
      {file && <ActionButton confirm="Replace this image everywhere it is used, including live pages?" className="btn btn-dark btn-sm" action={() => { const f = new FormData(); f.set("id", m.id); f.set("file", file); return replaceMedia(f); }} onDone={onChange}>Replace image</ActionButton>}
      <ActionButton action={() => deleteMedia(m.id)} onDone={onChange} disabled={Boolean(used?.length)} confirm="Delete this image for good?" className="btn btn-line btn-sm">Delete image</ActionButton></aside>
  );
}

/** Image field used by dishes, categories, settings and the page editor. */
export function ImagePicker({ value, onChange, label = "Image", onItem }: { value: string; onChange: (url: string) => void; label?: string; onItem?: (m: MediaItem) => void }) {
  const ref = useRef<HTMLDialogElement>(null), [open, setOpen] = useState(false);
  return (
    <div className="grid gap-2"><span className="text-[0.95rem] font-semibold">{label}</span>
      {value && <img src={src(value, 480)} alt="" className="h-32 w-full rounded-[3px] bg-(--hover) object-contain" />}
      <div className="flex gap-2"><button type="button" className="btn btn-dark btn-sm" onClick={() => { setOpen(true); ref.current?.showModal(); }}>{value ? "Change" : "Choose image"}</button>{value && <button type="button" className="btn btn-line btn-sm" onClick={() => onChange("")}>Remove</button>}</div>
      <dialog ref={ref} aria-label="Choose an image" onClose={() => setOpen(false)} className="admin m-auto h-[88dvh] w-[min(62rem,94vw)] overflow-y-auto rounded-[3px] bg-ground p-6 text-ink"><div className="mb-4 flex justify-between"><h2>Choose an image</h2><button type="button" className="btn btn-line btn-sm" onClick={() => ref.current?.close()}>Close</button></div>{open && <MediaLibrary onPick={(m) => { onChange(m.url); onItem?.(m); ref.current?.close(); }} />}</dialog></div>
  );
}
