"use client";
import { useState } from "react";
import { lookupOrder } from "@/server/actions/shop";
import { FieldRow, Form, Submit } from "../site/Form";
import { OrderProgress, type Progress } from "./OrderProgress";

export function TrackLookup() {
  const [o, setO] = useState<(Progress & { number: number }) | null>(null);
  return <><Form action={lookupOrder} onDone={(d) => setO(d as typeof o)} className="grid gap-5"><FieldRow label="Order number" name="number" inputMode="numeric" required /><FieldRow label="Email you ordered with" name="email" type="email" autoComplete="email" required /><Submit>Find my order</Submit></Form>{o && <section className="mt-12" aria-live="polite"><h2 className="mb-4 text-3xl">Order {o.number}</h2><OrderProgress o={o} /></section>}</>;
}
