"use client";
import Link from "next/link";
import { useRouter } from "next/navigation";
import { useState, useTransition } from "react";
import type { Settings } from "@/lib/settings-schema";
import { formatMoney } from "@/lib/money";
import { checkCoupon, placeOrder } from "@/server/actions/shop";
import { useCart } from "../site/Cart";
import { FieldRow, Form, Submit } from "../site/Form";

type Totals = { subtotal: number; discount: number; deliveryFee: number; tax: number; total: number };
type Prefill = { name: string; email: string; phone: string; address: string; city: string; postcode: string } | null;

export function Checkout({ ordering: o, prefill }: { ordering: Settings["ordering"]; prefill: Prefill }) {
  const { cart, refresh } = useCart(), router = useRouter();
  const [how, setHow] = useState<"DELIVERY" | "PICKUP">(o.delivery ? "DELIVERY" : "PICKUP");
  const [code, setCode] = useState(""), [coupon, setCoupon] = useState<{ code: string; at: number; delivery: Totals; pickup: Totals } | null>(null), [note, setNote] = useState(""), [checking, start] = useTransition();
  if (!cart) return <p>Loading your order.</p>;
  if (!cart.lines.length) return <div><p className="reading mb-6">Your order is empty.</p><Link href="/menu" className="btn">See the menu</Link></div>;
  if (!o.acceptingOrders || (!o.delivery && !o.pickup)) return <p className="reading">We are not taking online orders right now. Your order is saved for when we open again.</p>;
  const live = coupon?.at === cart.subtotal ? coupon : null; // a changed cart needs the code checked again
  const t: Totals = (live ?? cart.estimate)[how === "DELIVERY" ? "delivery" : "pickup"], money = (n: number) => formatMoney(n, cart.currency);
  const short = o.minimumOrder - cart.subtotal, blocked = cart.lines.some((l) => l.problem), pay = how === "DELIVERY" ? { value: "CASH_ON_DELIVERY", on: o.cashOnDelivery, label: "Cash when it arrives" } : { value: "PAY_AT_COUNTER", on: o.payAtCounter, label: "Pay at the counter" };
  const apply = () => start(async () => { const r = await checkCoupon(code); if (r.ok) { setCoupon({ ...r.data, at: cart.subtotal }); setNote(""); } else { setCoupon(null); setNote(r.error); } });
  const p = prefill;
  return (
    <Form action={placeOrder} onDone={(d) => { router.push((d as { url: string }).url); void refresh(); }} className="grid items-start gap-12 lg:grid-cols-[1.5fr_1fr]">
      <div className="grid gap-12">
        <fieldset><legend className="mb-4 text-3xl font-extrabold">How do you want it?</legend><div className="grid gap-3 sm:grid-cols-2">
          {([["DELIVERY", o.delivery, "Delivery", o.deliveryEstimate], ["PICKUP", o.pickup, "Pickup", o.pickupEstimate]] as const).filter(([, on]) => on).map(([v, , l, eta]) => <label key={v} className="chip !min-h-20 flex-col !items-start justify-center gap-0.5 !px-5"><input type="radio" name="fulfilment" value={v} checked={how === v} onChange={() => setHow(v)} className="sr-only" /><span className="text-xl font-extrabold">{l}</span><span className="font-normal">{eta}</span></label>)}</div>
          {how === "DELIVERY" && o.deliveryArea && <p className="mt-3">We deliver to {o.deliveryArea}.</p>}</fieldset>
        <fieldset className="grid gap-5"><legend className="mb-4 text-3xl font-extrabold">Your details</legend>
          {!p && <p className="mb-1">Ordering as a guest. <Link href="/login?next=/checkout" className="link font-semibold">Log in</Link> to use your saved details.</p>}
          <FieldRow label="Name" name="name" autoComplete="name" defaultValue={p?.name} required /><div className="grid gap-5 sm:grid-cols-2"><FieldRow label="Email" name="email" type="email" autoComplete="email" defaultValue={p?.email} required /><FieldRow label="Phone" name="phone" type="tel" autoComplete="tel" defaultValue={p?.phone} required /></div>
          {how === "DELIVERY" && <><FieldRow label="Address" name="address" autoComplete="street-address" defaultValue={p?.address} required /><div className="grid gap-5 sm:grid-cols-2"><FieldRow label="Town or city" name="city" autoComplete="address-level2" defaultValue={p?.city} required /><FieldRow label="Postcode (optional)" name="postcode" autoComplete="postal-code" defaultValue={p?.postcode} /></div></>}
          <FieldRow label="Notes for the kitchen or driver (optional)" name="notes" area maxLength={500} /></fieldset>
        <fieldset><legend className="mb-4 text-3xl font-extrabold">Payment</legend>{pay.on ? <label className="chip !min-h-14 !px-5"><input type="radio" name="payment" value={pay.value} checked readOnly className="sr-only" />{pay.label}</label> : <p className="field-error">No payment method is set up for {how === "DELIVERY" ? "delivery" : "pickup"} yet.</p>}</fieldset>
      </div>
      <aside aria-label="Order summary" className="grid gap-5 bg-surface p-6 md:p-8 lg:sticky lg:top-24">
        <ul className="grid gap-2.5">{cart.lines.map((l) => <li key={l.id} className="flex justify-between gap-4"><span><strong>{l.quantity} × {l.name}</strong>{l.options.length > 0 && <><br />{l.options.map((x) => x.name).join(", ")}</>}{l.problem && <span className="field-error block">{l.problem}</span>}</span><span className="tabular-nums">{l.problem ? "" : money(l.lineTotal)}</span></li>)}</ul>
        <Link href="/cart" className="link justify-self-start font-semibold">Change order</Link>
        <div><label htmlFor="code" className="mb-1.5 block font-semibold">Discount code</label><div className="flex gap-2"><input id="code" className="input uppercase" value={code} onChange={(e) => setCode(e.target.value)} onKeyDown={(e) => { if (e.key === "Enter") { e.preventDefault(); if (code) apply(); } }} autoComplete="off" /><button type="button" className="btn btn-dark btn-sm !min-h-[52px]" disabled={checking || !code} onClick={apply}>Apply</button></div><p role="status" className={`mt-1.5 empty:hidden ${live ? "font-semibold" : "field-error"}`}>{live ? <>{live.code} takes off {money(live.delivery.discount)}. <button type="button" className="link" onClick={() => { setCoupon(null); setCode(""); }}>Remove</button></> : coupon ? "Your order changed, so apply the code again." : note}</p></div>
        <dl className="grid gap-2 border-t-2 border-(--line) pt-4 [&>div]:flex [&>div]:justify-between [&_dd]:tabular-nums">
          <div><dt>Subtotal</dt><dd>{money(t.subtotal)}</dd></div>{t.discount > 0 && <div><dt>Discount</dt><dd>−{money(t.discount)}</dd></div>}{how === "DELIVERY" && <div><dt>Delivery</dt><dd>{t.deliveryFee ? money(t.deliveryFee) : "Free"}</dd></div>}{t.tax > 0 && <div><dt>{o.taxLabel}{o.taxIncluded && " (included)"}</dt><dd>{money(t.tax)}</dd></div>}
          <div className="pt-2 text-2xl font-extrabold"><dt>Total</dt><dd data-total>{money(t.total)}</dd></div></dl>
        <input type="hidden" name="coupon" value={live?.code ?? ""} /><input type="hidden" name="seenTotal" value={t.total} />
        {short > 0 && <p className="field-error">Add {money(short)} more to reach the {money(o.minimumOrder)} minimum.</p>}
        <Submit className="btn w-full" disabled={short > 0 || blocked || !pay.on}>Place order</Submit>
        <p className="text-[0.92rem]">By ordering you agree to our <Link href="/terms" className="link">terms</Link> and <Link href="/refunds" className="link">refund policy</Link>.</p>
      </aside>
    </Form>
  );
}
