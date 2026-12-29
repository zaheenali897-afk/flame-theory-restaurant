"use client";
import Link from "next/link";
import { useSearchParams } from "next/navigation";
import { useEffect, useState } from "react";
import type { SiteData } from "@/lib/catalog";
import { addDays, localNow, prettyDate, prettyTime } from "@/lib/schedule";
import { getSlots, reserve } from "@/server/actions/guest";
import { FieldRow, Form, Submit } from "./Form";

type Slot = { time: string; free: boolean };
export function BookingForm({ data }: { data: SiteData }) {
  const { reservations: r, hours, contact } = data.settings, params = useSearchParams();
  const today = localNow(hours.timezone).date, asked = params.get("date") ?? "";
  const [date, setDate] = useState(/^\d{4}-\d{2}-\d{2}$/.test(asked) && asked >= today ? asked : today), [guests, setGuests] = useState(Math.min(r.maxParty, Math.max(1, Number(params.get("guests")) || 2)));
  const [slots, setSlots] = useState<{ key: string; list: Slot[]; error?: string } | null>(null), [time, setTime] = useState(""), [done, setDone] = useState<{ date: string; time: string; guests: number } | null>(null), [round, setRound] = useState(0);
  const key = `${date}/${guests}/${round}`;
  useEffect(() => { let live = true; void getSlots(date, guests).then((x) => { if (live) setSlots(x.ok ? { key, list: x.data } : { key, list: [], error: x.error }); }); return () => { live = false; }; }, [date, guests, key]);
  if (!r.enabled) return <p className="reading">Online booking is closed right now.{contact.phone && ` Call us on ${contact.phone}.`}</p>;
  if (done) return <div role="status" className="max-w-2xl bg-ember p-8 text-obsidian md:p-12"><h2 className="text-4xl md:text-5xl">We have your request</h2><p className="reading mt-4">{done.guests} {done.guests === 1 ? "guest" : "guests"} on {prettyDate(done.date, { weekday: "long", day: "numeric", month: "long" })} at {prettyTime(done.time)}. We will confirm using the contact details you gave. If you are logged in, you can also follow it in your account.</p><button type="button" className="btn btn-dark mt-7" onClick={() => { setDone(null); setTime(""); setRound(round + 1); }}>Book another table</button></div>;
  const fresh = slots?.key === key, free = fresh ? slots.list : [];
  return (
    <Form action={reserve} onDone={(d) => setDone(d as typeof done)} className="grid gap-10 lg:grid-cols-2 lg:gap-16">
      <div className="grid content-start gap-6"><div className="grid grid-cols-[1fr_7rem] gap-4">
        <label className="field"><span>Date</span><input suppressHydrationWarning type="date" name="date" className="input" value={date} min={today} max={addDays(today, r.daysAhead)} required onChange={(e) => { if (e.target.value) { setDate(e.target.value); setTime(""); } }} /></label>
        <label className="field"><span>Guests</span><input type="number" name="guests" className="input" value={guests} min={1} max={r.maxParty} required onChange={(e) => { const n = Math.min(r.maxParty, Math.max(1, Number(e.target.value) || 1)); setGuests(n); setTime(""); }} /></label></div>
        <fieldset aria-busy={!fresh}><legend className="mb-3 font-bold">Time</legend>
          {!fresh ? <p>Checking times.</p> : slots.error ? <p className="field-error">{slots.error}</p> : free.length ? <div className="grid grid-cols-3 gap-2 sm:grid-cols-4">{free.map((x) => <label key={x.time} className="chip justify-center !px-2"><input type="radio" name="time" value={x.time} required className="sr-only" disabled={!x.free} checked={time === x.time} onChange={() => setTime(x.time)} />{prettyTime(x.time)}</label>)}</div> : <p className="reading">No tables online for {prettyDate(date)}. Try another day{contact.phone ? `, or call ${contact.phone}` : ""}.</p>}</fieldset>
        <p className="text-[0.95rem]">For more than {r.maxParty} guests, <Link href="/contact" className="link">write to us</Link>.</p></div>
      <div className="grid content-start gap-5"><FieldRow label="Name" name="name" autoComplete="name" required /><FieldRow label="Email" name="email" type="email" autoComplete="email" required /><FieldRow label="Phone" name="phone" type="tel" autoComplete="tel" required /><FieldRow label="Special requests (optional)" name="requests" area maxLength={500} /><Submit>Request this table</Submit></div>
    </Form>
  );
}
