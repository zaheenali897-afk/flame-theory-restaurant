"use client";
import Link from "next/link";
import { formatMoney } from "@/lib/money";
import { CartLines, useCart } from "../site/Cart";

export function CartPage() {
  const { cart } = useCart();
  if (cart && !cart.lines.length) return <div><p className="reading mb-6">Nothing here yet. Everything on the menu is cooked to order.</p><Link href="/menu" className="btn">See the menu</Link></div>;
  return (
    <div className="grid items-start gap-12 lg:grid-cols-[1.5fr_1fr]">
      <CartLines />
      {cart && <aside aria-label="Summary" className="grid gap-4 bg-surface p-6 md:p-8 lg:sticky lg:top-28"><p className="flex justify-between text-2xl font-extrabold"><span>Subtotal</span><span className="tabular-nums">{formatMoney(cart.subtotal, cart.currency)}</span></p><p>Delivery and any discount are worked out at checkout.</p><Link href="/checkout" className="btn">Check out</Link><Link href="/menu" className="link justify-self-center py-2 font-semibold">Add something else</Link></aside>}
    </div>
  );
}
