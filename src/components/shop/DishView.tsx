"use client";
import { useRouter } from "next/navigation";
import { useEffect, useRef, useState } from "react";
import type { ProductDetail } from "@/lib/catalog";
import { formatMoney } from "@/lib/money";
import { src } from "@/lib/image";
import { priceLine } from "@/lib/pricing";
import { Qty, useCart } from "../site/Cart";
import { Img } from "../site/Img";
import { Arrow } from "../cms/dishes";

function Gallery({ p }: { p: ProductDetail }) {
  const images = p.images.length ? p.images : [{ id: "none", url: "", alt: "" }];
  const [i, setI] = useState(0), [zoom, setZoom] = useState(false), full = useRef<HTMLDialogElement>(null), pane = useRef<HTMLDivElement>(null);
  const go = (d: number) => { setZoom(false); setI((x) => (x + d + images.length) % images.length); };
  const track = (e: React.PointerEvent) => { const r = pane.current!.getBoundingClientRect(); pane.current!.style.setProperty("--x", `${((e.clientX - r.left) / r.width) * 100}%`); pane.current!.style.setProperty("--y", `${((e.clientY - r.top) / r.height) * 100}%`); };
  const keys = (e: React.KeyboardEvent) => { if (images.length > 1 && (e.key === "ArrowRight" || e.key === "ArrowLeft")) { e.preventDefault(); go(e.key === "ArrowRight" ? 1 : -1); } };
  const cur = images[i];
  // Every image stays mounted in the same box, so switching never changes the layout.
  return (
    <div onKeyDown={keys} className="lg:sticky lg:top-0 lg:h-dvh" style={{ background: p.category.color }}>
      <div ref={pane} className="relative aspect-[4/5] max-h-[86svh] w-full overflow-hidden lg:h-full lg:max-h-none lg:aspect-auto" onPointerMove={zoom ? track : undefined}>
        {images.map((im, k) => <Img key={im.id} url={im.url} alt={k === i ? im.alt : ""} aria-hidden={k !== i} sizes="(min-width:1024px) 56vw, 100vw" priority={k === 0} className={`absolute inset-0 h-full w-full object-cover transition-[opacity,transform] duration-500 ease-(--ease-heat) [transform-origin:var(--x,50%)_var(--y,50%)] ${k === i ? "opacity-100" : "opacity-0"} ${zoom && k === i ? "scale-[2.2]" : ""}`} />)}
        <button type="button" aria-label={zoom ? "Zoom out" : "Zoom in"} aria-pressed={zoom} onClick={(e) => { track(e as unknown as React.PointerEvent); setZoom(!zoom); }} className={`absolute inset-0 ${zoom ? "cursor-zoom-out" : "cursor-zoom-in"}`} />
        {images.length > 1 && <div role="group" aria-label="Choose a photo" className="absolute bottom-5 left-5 flex gap-2.5">{images.map((im, k) => <button key={im.id} type="button" onClick={() => { setZoom(false); setI(k); }} aria-label={`Photo ${k + 1} of ${images.length}`} aria-current={k === i} className="h-[4.6rem] w-[3.7rem] overflow-hidden rounded-[3px] opacity-80 shadow-[0_0_0_2px_var(--ivory)] transition-opacity hover:opacity-100 aria-[current=true]:opacity-100 aria-[current=true]:shadow-[0_0_0_4px_var(--burgundy)]"><Img url={im.url} alt="" sizes="4rem" className="h-full w-full object-cover" /></button>)}</div>}
        <button type="button" onClick={() => full.current?.showModal()} className="btn btn-light btn-sm !absolute bottom-5 right-5">Full screen</button>
      </div>
      <dialog ref={full} aria-label={`${p.name} photos`} onKeyDown={keys} className="m-0 h-dvh w-dvw bg-burgundy text-ivory"><div className="on-dark relative grid h-full place-items-center p-4"><img src={src(cur.url, 1600)} alt={cur.alt} className="max-h-[94dvh] max-w-full object-contain" />
        <button type="button" onClick={() => full.current?.close()} className="btn btn-light btn-sm !absolute right-4 top-4">Close</button>
        {images.length > 1 && <><button type="button" aria-label="Previous photo" onClick={() => go(-1)} className="btn btn-light !absolute left-4 top-1/2 !px-4"><Arrow flip /></button><button type="button" aria-label="Next photo" onClick={() => go(1)} className="btn btn-light !absolute right-4 top-1/2 !px-4"><Arrow /></button></>}</div></dialog>
    </div>
  );
}

export function DishView({ p, currency, editId }: { p: ProductDetail; currency: string; editId?: string }) {
  const { add, update, cart, busy } = useCart(), router = useRouter();
  const [picked, setPicked] = useState<string[]>(() => p.optionGroups.flatMap((g) => g.choices.filter((c) => c.isDefault && c.available).map((c) => c.id)));
  const [qty, setQty] = useState(1), [note, setNote] = useState(""), [error, setError] = useState("");
  const editing = editId ? cart?.lines.find((l) => l.id === editId && l.productId === p.id) : undefined;
  const loaded = useRef(false);
  useEffect(() => { if (editing && !loaded.current) { loaded.current = true; setPicked(editing.choiceIds); setQty(editing.quantity); setNote(editing.note); } }, [editing]);
  const toggle = (g: ProductDetail["optionGroups"][number], id: string) => { setError(""); setPicked((x) => { const mine = g.choices.map((c) => c.id); if (g.maxSelect === 1) return [...x.filter((y) => !mine.includes(y)), ...(x.includes(id) && g.minSelect === 0 ? [] : [id])]; return x.includes(id) ? x.filter((y) => y !== id) : [...x, id]; }); };
  // Shown for guidance only; the server prices the line again from the database.
  const live = p.price + p.optionGroups.flatMap((g) => g.choices).filter((c) => picked.includes(c.id)).reduce((n, c) => n + c.priceDelta, 0);
  const submit = async () => {
    const check = priceLine(p, picked); if (!check.ok) return setError(check.error);
    const r = editing ? await update({ itemId: editing.id, choiceIds: picked, quantity: qty, note }) : await add({ productId: p.id, choiceIds: picked, quantity: qty, note });
    if (!r.ok) setError(r.error); else if (editing) router.push("/cart");
  };
  const facts = [p.heatC !== null && ["Cooked at", `${p.heatC}°C`], p.cookTime && ["For", p.cookTime], p.fuel && ["Over", p.fuel]].filter((x): x is string[] => Boolean(x));
  return (
    <div className="grid lg:grid-cols-[1.25fr_1fr]">
      <Gallery p={p} />
      <div className="px-(--gutter) pb-24 pt-10 lg:px-[clamp(32px,4vw,72px)] lg:pt-[calc(var(--header)+48px)]">
        <h1 className="heat-in text-[clamp(2.8rem,5.4vw,5.6rem)]">{p.name}</h1>
        <p className="reading mt-5">{p.description}</p>
        {facts.length > 0 && <dl className="mt-8 flex flex-wrap gap-x-10 gap-y-4 border-y-2 border-(--line) py-5">{facts.map(([k, v]) => <div key={k}><dt className="text-[0.95rem]">{k}</dt><dd className="text-2xl font-extrabold">{v}</dd></div>)}</dl>}
        {(p.dietary.length > 0 || p.allergens) && <p className="mt-5 text-[0.98rem]">{p.dietary.length > 0 && <strong>{p.dietary.join(", ")}. </strong>}{p.allergens && <>Contains {p.allergens}. Everything is cooked in one kitchen, so tell us about any allergy.</>}</p>}
        <form className="mt-8 grid gap-8" onSubmit={(e) => { e.preventDefault(); void submit(); }}>
          {p.optionGroups.map((g) => { const n = g.choices.filter((c) => picked.includes(c.id)).length; return (
            <fieldset key={g.id}><legend className="mb-3 flex w-full items-baseline justify-between gap-4"><span className="text-xl font-extrabold">{g.name}</span><span className="text-[0.92rem]">{g.minSelect > 0 ? `Choose ${g.minSelect === g.maxSelect ? g.minSelect : `${g.minSelect} to ${g.maxSelect}`}` : `Optional${g.maxSelect > 1 ? `, up to ${g.maxSelect}` : ""}`}</span></legend>
              <div className="flex flex-wrap gap-2">{g.choices.map((c) => { const on = picked.includes(c.id); return <label key={c.id} className="chip gap-3 !min-h-12"><input type={g.maxSelect === 1 && g.minSelect === 1 ? "radio" : "checkbox"} name={g.id} className="sr-only" checked={on} disabled={!c.available || (!on && g.maxSelect > 1 && n >= g.maxSelect)} onChange={() => toggle(g, c.id)} />{c.name}{c.priceDelta !== 0 && <span className="font-normal tabular-nums">{c.priceDelta > 0 ? "+" : "−"}{formatMoney(Math.abs(c.priceDelta), currency)}</span>}</label>; })}</div></fieldset>); })}
          <label className="field"><span>Special instructions (optional)</span><textarea className="input !min-h-20" maxLength={300} value={note} onChange={(e) => setNote(e.target.value)} /></label>
          <div className="flex flex-wrap items-center gap-4"><Qty value={qty} onChange={setQty} label="Quantity" />
            <button className="btn min-w-60 flex-1" disabled={busy || p.soldOut}>{p.soldOut ? "Sold out today" : <>{editing ? "Update order" : "Add to order"}<span className="tabular-nums">{formatMoney(live * qty, currency)}</span></>}</button></div>
          <p role="alert" className="field-error empty:hidden">{error}</p>
        </form>
      </div>
    </div>
  );
}
