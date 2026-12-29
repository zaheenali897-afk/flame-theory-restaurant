"use client";
import { useRouter } from "next/navigation";
import { useEffect } from "react";
import type { Fulfilment, OrderStatus } from "@/generated/prisma/enums";
import { STATUS_LABEL, stepsFor } from "@/lib/order-flow";

export type Progress = { status: OrderStatus; fulfilment: Fulfilment; events: { status: OrderStatus; at: string }[] };
const time = (iso: string) => new Intl.DateTimeFormat(undefined, { hour: "numeric", minute: "2-digit" }).format(new Date(iso));

/** Each finished stage is set wider, so the order visibly heats up as it moves along. */
export function OrderProgress({ o, live }: { o: Progress; live?: boolean }) {
  const router = useRouter(), done = o.status === "COMPLETED" || o.status === "CANCELLED";
  useEffect(() => {
    if (!live || done) return;
    const t = setInterval(() => { if (!document.hidden) router.refresh(); }, 15000);
    return () => clearInterval(t);
  }, [live, done, router]);
  if (o.status === "CANCELLED") return <p role="status" className="bg-charcoal p-6 text-2xl font-extrabold text-ivory">This order was cancelled.</p>;
  const steps = stepsFor(o.fulfilment), at = steps.indexOf(o.status);
  return (
    <ol aria-label="Order progress">{steps.map((s, i) => { const e = o.events.find((x) => x.status === s); return (
      <li key={s} aria-current={i === at ? "step" : undefined} className={`flex items-baseline justify-between gap-4 border-t-2 border-(--line) px-4 py-3 last:border-b-2 ${i === at ? "bg-ember text-obsidian" : i < at ? "" : "opacity-55"}`}><span className="text-2xl font-extrabold md:text-3xl" style={{ fontStretch: `${i <= at ? 78 + i * 9 : 68}%` }}>{STATUS_LABEL[s]}</span>{e && <time suppressHydrationWarning dateTime={e.at} className="tabular-nums">{time(e.at)}</time>}</li>); })}</ol>
  );
}
