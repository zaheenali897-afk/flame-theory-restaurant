"use client";
import { useId } from "react";
import type { Content, Field, LinkValue } from "@/lib/cms/schema";
import { ImagePicker } from "../admin/MediaLibrary";

const label = "text-[0.9rem] font-semibold";
type P = { value: unknown; onChange: (v: unknown) => void; products: { id: string; name: string }[]; onAlt?: (s: string) => void };
/** One control for each kind of field in the section catalogue. */
export function FieldInput({ f, value, onChange, products, onAlt }: P & { f: Field }) {
  const id = useId(), s = typeof value === "string" ? value : "";
  const wrap = (child: React.ReactNode) => <div className="grid gap-1.5" data-field={f.key}><label htmlFor={id} className={label}>{f.label}</label>{child}{f.help && <p className="text-sm">{f.help}</p>}</div>;
  switch (f.kind) {
    case "text": return wrap(<input id={id} className="input" value={s} maxLength={f.max} onChange={(e) => onChange(e.target.value)} />);
    case "textarea": case "rich": return wrap(<textarea id={id} className="input" style={{ minHeight: f.kind === "rich" ? 360 : 110 }} value={s} maxLength={f.max} onChange={(e) => onChange(e.target.value)} />);
    case "image": return <div data-field={f.key}><ImagePicker label={f.label} value={s} onChange={onChange} onItem={(m) => onAlt?.(m.alt)} /></div>;
    case "toggle": return <label data-field={f.key} className={`flex items-center gap-2.5 ${label}`}><input type="checkbox" className="h-5 w-5 accent-(--burgundy)" checked={value === true} onChange={(e) => onChange(e.target.checked)} />{f.label}</label>;
    case "number": return wrap(<input id={id} type="number" className="input" min={f.min} max={f.max} value={Number(value)} onChange={(e) => onChange(Math.min(f.max, Math.max(f.min, Number(e.target.value) || f.min)))} />);
    case "select": return wrap(<select id={id} className="input" value={s} onChange={(e) => onChange(e.target.value)}>{f.options.map((o) => <option key={o.value} value={o.value}>{o.label}</option>)}</select>);
    case "link": { const l = (value ?? { label: "", href: "" }) as LinkValue; return <fieldset data-field={f.key} className="grid gap-2"><legend className={`${label} mb-1.5`}>{f.label}</legend><input className="input" aria-label={`${f.label} text`} placeholder="Text" maxLength={60} value={l.label} onChange={(e) => onChange({ ...l, label: e.target.value })} /><input className="input" aria-label={`${f.label} link`} placeholder="/menu or https://" value={l.href} onChange={(e) => onChange({ ...l, href: e.target.value })} />{l.href && !/^(\/|#|https:\/\/|mailto:|tel:)/.test(l.href) && <p className="field-error">Links start with /, https://, mailto: or tel:</p>}<p className="text-sm">Leave the text empty to hide this button.</p></fieldset>; }
    case "products": { const ids = (value as string[]) ?? []; return <fieldset data-field={f.key}><legend className={`${label} mb-1.5`}>{f.label}</legend>{f.help && <p className="mb-2 text-sm">{f.help}</p>}<div className="max-h-56 overflow-y-auto rounded-[3px] border border-(--line) p-2">{products.map((p) => <label key={p.id} className="flex min-h-9 items-center gap-2.5"><input type="checkbox" className="h-4 w-4 accent-(--burgundy)" checked={ids.includes(p.id)} onChange={(e) => onChange(e.target.checked ? [...ids, p.id] : ids.filter((x) => x !== p.id))} />{p.name}</label>)}</div></fieldset>; }
    case "list": {
      const rows = (value as Content[]) ?? [], set = (i: number, r: Content) => onChange(rows.map((x, k) => (k === i ? r : x))), swap = (i: number) => { const n = [...rows]; [n[i - 1], n[i]] = [n[i], n[i - 1]]; onChange(n); };
      return <fieldset data-field={f.key} className="grid gap-3"><legend className={`${label} mb-1.5`}>{f.label}</legend>{rows.map((r, i) => <details key={i} open={rows.length < 3} className="rounded-[3px] border border-(--line) p-3"><summary className="font-semibold">{String(r[f.item[0].key] || `${f.noun} ${i + 1}`)}</summary><div className="mt-3 grid gap-3">{f.item.map((g) => <FieldInput key={g.key} f={g} value={r[g.key]} products={products} onChange={(v) => set(i, { ...r, [g.key]: v })} />)}<div className="flex gap-2"><button type="button" className="btn btn-line btn-sm" disabled={!i} onClick={() => swap(i)}>Move up</button><button type="button" className="btn btn-line btn-sm" onClick={() => onChange(rows.filter((_, k) => k !== i))}>Remove</button></div></div></details>)}{rows.length < f.maxItems && <button type="button" className="btn btn-dark btn-sm justify-self-start" onClick={() => onChange([...rows, Object.fromEntries(f.item.map((g) => [g.key, ""]))])}>Add {f.noun}</button>}</fieldset>;
    }
  }
}
