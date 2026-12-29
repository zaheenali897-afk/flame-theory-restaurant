"use client";
import { useRouter } from "next/navigation";
import { useEffect, useState, useTransition } from "react";
import { toMajor, toMinor } from "@/lib/money";
import { deleteProduct, saveProduct, type ProductInput } from "@/server/actions/admin";
import { ActionButton } from "../site/ActionButton";
import { Img } from "../site/Img";
import { ImagePicker } from "./MediaLibrary";

type Group = ProductInput["optionGroups"][number];
const swap = <T,>(a: T[], i: number, j: number) => { if (j < 0 || j >= a.length) return a; const b = [...a]; [b[i], b[j]] = [b[j], b[i]]; return b; };
const DIETS = ["Vegetarian", "Vegan", "Gluten free", "Dairy free", "Halal", "Contains nuts", "Spicy"];

/** Money is edited as text in whole currency, so "12." can be typed, and stored in minor units. */
function Money({ value, currency, onChange, label, hideLabel }: { value: number; currency: string; onChange: (n: number) => void; label: string; hideLabel?: boolean }) {
  const [text, setText] = useState(String(toMajor(value, currency)));
  return <label className="field"><span className={hideLabel ? "sr-only" : ""}>{label}</span><input className="input" inputMode="decimal" value={text} onChange={(e) => { setText(e.target.value); const n = Number(e.target.value.replace(",", ".")); if (e.target.value.trim() !== "" && Number.isFinite(n)) onChange(toMinor(n, currency)); }} /></label>;
}
const Check = ({ on, set, children }: { on: boolean; set: (b: boolean) => void; children: React.ReactNode }) => <label className="flex min-h-10 items-center gap-2.5 font-semibold"><input type="checkbox" className="h-5 w-5 accent-(--burgundy)" checked={on} onChange={(e) => set(e.target.checked)} />{children}</label>;

export function DishEditor({ initial, categories, currency }: { initial: ProductInput; categories: { id: string; name: string }[]; currency: string }) {
  const [d, setD] = useState(initial), [msg, setMsg] = useState<{ ok: boolean; text: string } | null>(null), [saved, setSaved] = useState(JSON.stringify(initial)), [busy, start] = useTransition(), router = useRouter();
  const dirty = JSON.stringify(d) !== saved, up = (x: Partial<ProductInput>) => { setD((o) => ({ ...o, ...x })); setMsg(null); };
  useEffect(() => { if (!dirty) return; const f = (e: BeforeUnloadEvent) => e.preventDefault(); window.addEventListener("beforeunload", f); return () => window.removeEventListener("beforeunload", f); }, [dirty]);
  const group = (i: number, x: Partial<Group>) => up({ optionGroups: d.optionGroups.map((g, k) => (k === i ? { ...g, ...x } : g)) });
  const save = () => start(async () => { const r = await saveProduct(d).catch(() => ({ ok: false as const, error: "We could not reach the server. Your changes are still here." })); setMsg({ ok: r.ok, text: r.ok ? "Saved. The menu is updated." : r.error }); if (r.ok) { setSaved(JSON.stringify(d)); if (!d.id) router.replace(`/admin/menu/${r.data.id}`); else router.refresh(); } });
  const text = (k: "name" | "slug" | "tagline" | "cookTime" | "fuel" | "allergens", label: string, help?: string) => <label className="field"><span>{label}</span><input className="input" value={String(d[k] ?? "")} onChange={(e) => up({ [k]: e.target.value })} />{help && <span className="!text-sm !font-normal">{help}</span>}</label>;
  return (
    <div className="grid items-start gap-7 xl:grid-cols-[1.5fr_1fr]">
      <div className="grid gap-7">
        <section className="panel grid gap-4"><div className="grid gap-4 sm:grid-cols-2">{text("name", "Name")}<label className="field"><span>Category</span><select className="input" value={d.categoryId} onChange={(e) => up({ categoryId: e.target.value })}>{categories.map((c) => <option key={c.id} value={c.id}>{c.name}</option>)}</select></label></div>{text("tagline", "One-line summary")}<label className="field"><span>Description</span><textarea className="input !min-h-32" value={d.description} onChange={(e) => up({ description: e.target.value })} /></label><div className="grid gap-4 sm:grid-cols-2"><Money label={`Price (${currency})`} value={d.price} currency={currency} onChange={(price) => up({ price })} />{text("slug", "Web address", "Leave empty to use the name.")}</div></section>
        <section className="panel grid gap-4"><h2>Heat</h2><div className="grid gap-4 sm:grid-cols-3"><label className="field"><span>Temperature in °C</span><input className="input" type="number" value={d.heatC ?? ""} onChange={(e) => up({ heatC: e.target.value === "" ? null : Math.round(Number(e.target.value)) })} /></label>{text("cookTime", "Cooking time")}{text("fuel", "Cooked over")}</div></section>
        <section className="panel grid gap-4"><h2>Photos</h2>{d.images.length > 0 && <ul className="grid gap-3">{d.images.map((im, i) => <li key={`${im.url}${i}`} className="grid grid-cols-[5rem_1fr] gap-4"><Img url={im.url} alt="" sizes="5rem" className="aspect-[4/5] w-full object-cover" /><div className="grid content-start gap-2"><input className="input" aria-label={`Description of photo ${i + 1}`} placeholder="Describe this photo" value={im.alt} onChange={(e) => up({ images: d.images.map((x, k) => (k === i ? { ...x, alt: e.target.value } : x)) })} /><div className="flex gap-2"><button type="button" className="btn btn-line btn-sm" disabled={!i} onClick={() => up({ images: swap(d.images, i, i - 1) })}>Move up</button><button type="button" className="btn btn-line btn-sm" onClick={() => up({ images: d.images.filter((_, k) => k !== i) })}>Remove</button></div></div></li>)}</ul>}<ImagePicker label="Add a photo" value="" onChange={() => {}} onItem={(m) => up({ images: [...d.images, { url: m.url, alt: m.alt }] })} /></section>
        <section className="panel grid gap-5"><h2>Sizes, choices and extras</h2>
          {d.optionGroups.map((g, i) => (
            <fieldset key={i} className="grid gap-3 border-t-2 border-(--line) pt-4"><legend className="sr-only">{g.name || "New group"}</legend>
              <div className="grid gap-3 sm:grid-cols-[1fr_10rem_5.5rem_5.5rem]"><label className="field"><span>Group name</span><input className="input" value={g.name} onChange={(e) => group(i, { name: e.target.value })} /></label><label className="field"><span>Type</span><select className="input" value={g.kind} onChange={(e) => group(i, { kind: e.target.value as Group["kind"] })}><option value="VARIATION">Size or portion</option><option value="OPTION">Choice</option><option value="ADDON">Topping or extra</option></select></label><label className="field"><span>Min</span><input type="number" min={0} className="input" value={g.minSelect} onChange={(e) => group(i, { minSelect: Math.max(0, Number(e.target.value)) })} /></label><label className="field"><span>Max</span><input type="number" min={1} className="input" value={g.maxSelect} onChange={(e) => group(i, { maxSelect: Math.max(1, Number(e.target.value)) })} /></label></div>
              <p className="text-sm">{g.minSelect > 0 ? "Customers must choose." : "Customers can skip this."}</p>
              {g.choices.map((c, j) => { const set = (x: Partial<typeof c>) => group(i, { choices: g.choices.map((y, k) => (k === j ? { ...y, ...x } : y)) }); return <div key={j} className="grid items-center gap-3 sm:grid-cols-[1fr_7rem_auto_auto_auto]"><input className="input" aria-label="Option name" placeholder="Option name" value={c.name} onChange={(e) => set({ name: e.target.value })} /><Money hideLabel label={`Extra cost for ${c.name || "option"} in ${currency}`} value={c.priceDelta} currency={currency} onChange={(priceDelta) => set({ priceDelta })} /><Check on={c.isDefault} set={(isDefault) => set({ isDefault })}>Preselected</Check><Check on={c.available} set={(available) => set({ available })}>Available</Check><button type="button" className="link font-semibold" onClick={() => group(i, { choices: g.choices.filter((_, k) => k !== j) })}>Remove</button></div>; })}
              <div className="flex flex-wrap gap-2"><button type="button" className="btn btn-dark btn-sm" onClick={() => group(i, { choices: [...g.choices, { name: "", priceDelta: 0, available: true, isDefault: false }] })}>Add option</button><button type="button" className="btn btn-line btn-sm" disabled={!i} onClick={() => up({ optionGroups: swap(d.optionGroups, i, i - 1) })}>Move group up</button><button type="button" className="btn btn-line btn-sm" onClick={() => up({ optionGroups: d.optionGroups.filter((_, k) => k !== i) })}>Remove group</button></div></fieldset>
          ))}
          <button type="button" className="btn btn-dark btn-sm justify-self-start" onClick={() => up({ optionGroups: [...d.optionGroups, { name: "", kind: "OPTION", minSelect: 0, maxSelect: 1, choices: [{ name: "", priceDelta: 0, available: true, isDefault: false }] }] })}>Add a group</button></section>
      </div>
      <div className="grid gap-7 xl:sticky xl:top-6">
        <section className="panel grid gap-1"><Check on={d.available} set={(available) => up({ available })}>On the menu</Check><Check on={d.soldOut} set={(soldOut) => up({ soldOut })}>Sold out today</Check><Check on={d.featured} set={(featured) => up({ featured })}>Featured on the home page</Check>
          <div className="mt-3 flex flex-wrap items-center gap-3"><button type="button" className="btn btn-sm" disabled={busy || !dirty} onClick={save}>{busy ? "Saving" : "Save dish"}</button>{d.id && <ActionButton action={() => deleteProduct(d.id!)} confirm={`Delete ${initial.name}?`} onDone={() => router.push("/admin/menu")} className="btn btn-line btn-sm">Delete</ActionButton>}</div><p role="status" className={`mt-2 font-semibold empty:hidden ${msg && !msg.ok ? "field-error" : ""}`}>{msg?.text ?? (dirty ? "Not saved yet." : "")}</p></section>
        <section className="panel"><h2 className="mb-2">Dietary labels</h2>{[...new Set([...DIETS, ...d.dietary])].map((x) => <Check key={x} on={d.dietary.includes(x)} set={(on) => up({ dietary: on ? [...d.dietary, x] : d.dietary.filter((y) => y !== x) })}>{x}</Check>)}<div className="mt-3">{text("allergens", "Contains (allergens)", "Shown to customers. Check this with the kitchen.")}</div></section>
      </div>
    </div>
  );
}
