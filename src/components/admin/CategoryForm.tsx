"use client";
import { useRouter } from "next/navigation";
import { useState, useTransition } from "react";
import { saveCategory } from "@/server/actions/admin";
import { ImagePicker } from "./MediaLibrary";
import { useClose } from "./Popup";
type Cat = Parameters<typeof saveCategory>[0];
export function CategoryForm({ c }: { c?: Cat }) {
  const [d, setD] = useState<Cat>(c ?? { name: "", slug: "", description: "", image: "", color: "#f0b9b8", visible: true }), [err, setErr] = useState(""), [busy, start] = useTransition(), close = useClose(), router = useRouter();
  return (
    <form className="grid gap-4" onSubmit={(e) => { e.preventDefault(); start(async () => { const r = await saveCategory(d); if (!r.ok) return setErr(r.error); setErr(""); close(); router.refresh(); }); }}>
      <label className="field"><span>Name</span><input className="input" value={d.name} required onChange={(e) => setD({ ...d, name: e.target.value })} /></label><label className="field"><span>Web address</span><input className="input" value={d.slug} placeholder="Uses the name when empty" onChange={(e) => setD({ ...d, slug: e.target.value })} /></label><label className="field"><span>Description</span><textarea className="input" maxLength={300} value={d.description} onChange={(e) => setD({ ...d, description: e.target.value })} /></label>
      <label className="field"><span>Background colour</span><input type="color" className="h-11 w-20" value={d.color} onChange={(e) => setD({ ...d, color: e.target.value })} /></label><ImagePicker value={d.image} onChange={(image) => setD((x) => ({ ...x, image }))} />
      <label className="flex items-center gap-2.5 font-semibold"><input type="checkbox" className="h-5 w-5 accent-(--burgundy)" checked={d.visible} onChange={(e) => setD({ ...d, visible: e.target.checked })} />Show on the website</label><button className="btn btn-sm justify-self-start" disabled={busy}>Save category</button><p role="alert" className="field-error empty:hidden">{err}</p></form>
  );
}
