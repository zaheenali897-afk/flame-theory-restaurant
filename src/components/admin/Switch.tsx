"use client";
import { useRouter } from "next/navigation";
import { useOptimistic, useTransition } from "react";
import { reorder, toggleProduct } from "@/server/actions/admin";
export function DishSwitch({ id, field, on, label }: { id: string; field: "available" | "soldOut" | "featured"; on: boolean; label: string }) {
  const [now, set] = useOptimistic(on), [, start] = useTransition(), router = useRouter();
  return <button type="button" role="switch" aria-checked={now} aria-label={label} onClick={() => start(async () => { set(!now); await toggleProduct(id, field, !now); router.refresh(); })} className={`relative h-7 w-12 rounded-full transition-colors after:absolute after:left-1 after:top-1 after:h-5 after:w-5 after:rounded-full after:bg-ivory after:transition-transform ${now ? "bg-obsidian after:translate-x-5" : "bg-obsidian/40"}`} />;
}
export function Move({ kind, ids, i, name }: { kind: "category" | "product"; ids: string[]; i: number; name: string }) {
  const [busy, start] = useTransition(), router = useRouter();
  const go = (d: number) => start(async () => { const n = [...ids]; [n[i], n[i + d]] = [n[i + d], n[i]]; await reorder(kind, n); router.refresh(); });
  const b = "grid h-9 w-9 place-items-center rounded-[3px] font-bold hover:bg-(--hover) disabled:opacity-30";
  return <span className="inline-flex"><button type="button" className={b} disabled={busy || !i} aria-label={`Move ${name} up`} onClick={() => go(-1)}>↑</button><button type="button" className={b} disabled={busy || i === ids.length - 1} aria-label={`Move ${name} down`} onClick={() => go(1)}>↓</button></span>;
}
