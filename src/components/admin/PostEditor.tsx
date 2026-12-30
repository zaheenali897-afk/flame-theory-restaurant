"use client";
import { useRouter } from "next/navigation";
import { useEffect, useState, useTransition } from "react";
import type { Block, PostInput } from "@/lib/blog-schema";
import { deletePost, savePost } from "@/server/actions/blog";
import { ActionButton } from "../site/ActionButton";
import { ImagePicker } from "./MediaLibrary";

export function PostEditor({ initial, dishes, topics }: { initial: PostInput; dishes: { id: string; name: string }[]; topics: string[] }) {
  const [d, setD] = useState(initial), [msg, setMsg] = useState<{ ok: boolean; text: string } | null>(null), [saved, setSaved] = useState(JSON.stringify(initial)), [busy, start] = useTransition(), router = useRouter();
  const dirty = JSON.stringify(d) !== saved, up = (x: Partial<PostInput>) => { setD((o) => ({ ...o, ...x })); setMsg(null); };
  useEffect(() => { if (!dirty) return; const f = (e: BeforeUnloadEvent) => e.preventDefault(); window.addEventListener("beforeunload", f); return () => window.removeEventListener("beforeunload", f); }, [dirty]);
  const save = (published: boolean) => start(async () => {
    const next = { ...d, published }, r = await savePost(next).catch(() => ({ ok: false as const, error: "We could not reach the server. Your changes are still here." }));
    setMsg({ ok: r.ok, text: r.ok ? (published ? "Saved. The article is live." : "Saved as a draft. Visitors cannot see it.") : r.error });
    if (!r.ok) return;
    const now = { ...next, slug: r.data.slug }; setD(now); setSaved(JSON.stringify(now));
    if (d.id) router.refresh(); else router.replace(`/admin/blog/${r.data.id}`);
  });
  const set = (i: number, x: Partial<Block>) => up({ blocks: d.blocks.map((b, k) => (k === i ? ({ ...b, ...x } as Block) : b)) });
  const move = (i: number, j: number) => { const b = [...d.blocks]; [b[i], b[j]] = [b[j], b[i]]; up({ blocks: b }); };
  const text = (k: "title" | "slug" | "coverAlt", label: string, help?: string) => <label className="field"><span>{label}</span><input className="input" value={d[k]} onChange={(e) => up({ [k]: e.target.value })} />{help && <span className="!text-sm !font-normal">{help}</span>}</label>;
  return (
    <div className="grid items-start gap-7 xl:grid-cols-[1.7fr_1fr]">
      <div className="grid gap-7">
        <section className="panel grid gap-4">{text("title", "Title")}<label className="field"><span>Summary</span><textarea className="input" maxLength={300} value={d.excerpt} onChange={(e) => up({ excerpt: e.target.value })} /><span className="!text-sm !font-normal">One or two sentences. Shown under the title, in the list and in search results.</span></label></section>
        <section className="grid gap-4"><h2>Article</h2><p>Start a line with ## for a heading, or with a dash and a space for a list. Write a link as [our menu](/menu).</p>
          {d.blocks.map((b, i) => (
            <fieldset key={i} className="panel grid gap-3"><legend className="sr-only">{b.type === "text" ? "Text" : "Picture"} {i + 1}</legend>
              {b.type === "text" ? <textarea className="input !min-h-64" aria-label={`Text ${i + 1}`} value={b.text} onChange={(e) => set(i, { text: e.target.value })} />
                : <><ImagePicker label="Picture" value={b.url} onChange={(url) => { if (url) set(i, { url }); else up({ blocks: d.blocks.filter((_, k) => k !== i) }); }} onItem={(m) => set(i, { url: m.url, alt: m.alt })} /><label className="field"><span>Description, for people who cannot see it</span><input className="input" value={b.alt} onChange={(e) => set(i, { alt: e.target.value })} /></label><label className="field"><span>Caption (optional)</span><input className="input" value={b.caption} onChange={(e) => set(i, { caption: e.target.value })} /></label><label className="flex min-h-10 items-center gap-2.5 font-semibold"><input type="checkbox" className="h-5 w-5 accent-(--burnt)" checked={b.tall} onChange={(e) => set(i, { tall: e.target.checked })} />Show it tall, for an upright photo</label></>}
              <div className="flex flex-wrap gap-2"><button type="button" className="btn btn-line btn-sm" disabled={!i} onClick={() => move(i, i - 1)}>Move up</button><button type="button" className="btn btn-line btn-sm" disabled={i === d.blocks.length - 1} onClick={() => move(i, i + 1)}>Move down</button><button type="button" className="btn btn-line btn-sm" onClick={() => up({ blocks: d.blocks.filter((_, k) => k !== i) })}>Remove</button></div></fieldset>
          ))}
          <div className="flex flex-wrap items-end gap-6"><button type="button" className="btn btn-dark btn-sm" onClick={() => up({ blocks: [...d.blocks, { type: "text", text: "" }] })}>Add text</button><ImagePicker label="Add a picture" value="" onChange={() => {}} onItem={(m) => up({ blocks: [...d.blocks, { type: "image", url: m.url, alt: m.alt, caption: "", tall: m.height > m.width }] })} /></div></section>
      </div>
      <div className="grid gap-7 xl:sticky xl:top-6">
        <section className="panel grid gap-3"><p>{d.published ? "This article is live." : "This is a draft. Visitors cannot see it."}</p>
          <div className="flex flex-wrap gap-2">{d.published ? <><button type="button" className="btn btn-sm" disabled={busy || !dirty} onClick={() => save(true)}>{busy ? "Saving" : "Save changes"}</button><button type="button" className="btn btn-line btn-sm" disabled={busy} onClick={() => save(false)}>Take it down</button></> : <><button type="button" className="btn btn-sm" disabled={busy} onClick={() => save(true)}>{busy ? "Saving" : "Publish"}</button><button type="button" className="btn btn-dark btn-sm" disabled={busy || !dirty} onClick={() => save(false)}>Save draft</button></>}{d.id && <ActionButton action={() => deletePost(d.id!)} confirm={`Delete ${initial.title || "this article"} for good?`} onDone={() => router.push("/admin/blog")} className="btn btn-line btn-sm">Delete</ActionButton>}</div>
          <p role="status" className={`font-semibold empty:hidden ${msg && !msg.ok ? "field-error" : ""}`}>{msg?.text ?? (dirty ? "Not saved yet." : "")}</p></section>
        <section className="panel grid gap-4"><ImagePicker label="Main picture" value={d.cover} onChange={(cover) => up({ cover })} onItem={(m) => up({ cover: m.url, coverAlt: m.alt })} />{text("coverAlt", "Description of the main picture")}</section>
        <section className="panel grid gap-4"><label className="field"><span>Topic</span><input className="input" list="topics" value={d.topic} onChange={(e) => up({ topic: e.target.value })} /><datalist id="topics">{topics.map((t) => <option key={t} value={t} />)}</datalist></label><label className="field"><span>Dish to show at the end</span><select className="input" value={d.productId ?? ""} onChange={(e) => up({ productId: e.target.value || null })}><option value="">None</option>{dishes.map((x) => <option key={x.id} value={x.id}>{x.name}</option>)}</select></label>{text("slug", "Web address", "Leave empty to use the title. Changing it breaks old links.")}</section>
      </div>
    </div>
  );
}
