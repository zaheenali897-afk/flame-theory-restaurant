"use client";
import Link from "next/link";
import { createContext, useCallback, useContext, useEffect, useMemo, useRef, useState, useTransition } from "react";
import type { CartView } from "@/lib/cart";
import type { Result } from "@/lib/action";
import { formatMoney } from "@/lib/money";
import { addToCart, updateCartItem } from "@/server/actions/shop";
import { Img } from "./Img";

type Me = { name: string; staff: boolean } | null;
type Ctx = { cart: CartView | null; me: Me; busy: boolean; notice: string; add: (i: Parameters<typeof addToCart>[0], open?: boolean) => Promise<Result<CartView>>; update: (i: Parameters<typeof updateCartItem>[0]) => Promise<Result<CartView>>; openCart: () => void; refresh: () => Promise<void> };
const CartCtx = createContext<Ctx | null>(null);
export const useCart = () => { const c = useContext(CartCtx); if (!c) throw new Error("useCart needs CartProvider"); return c; };

export function CartProvider({ children }: { children: React.ReactNode }) {
  const [cart, setCart] = useState<CartView | null>(null), [me, setMe] = useState<Me>(null), [notice, setNotice] = useState(""), [busy, start] = useTransition();
  const dialog = useRef<HTMLDialogElement>(null);
  const refresh = useCallback(async () => { const r = await fetch("/api/me").catch(() => null); if (r?.ok) { const d = await r.json(); setCart(d.cart); setMe(d.user); } }, []);
  useEffect(() => { void fetch("/api/me").then((r) => (r.ok ? r.json() : null)).then((d) => { if (d) { setCart(d.cart); setMe(d.user); } }).catch(() => {}); }, []);
  const mutate = useCallback((fn: () => Promise<Result<CartView>>) => new Promise<Result<CartView>>((done) => start(async () => {
    const r = await fn().catch((): Result<CartView> => ({ ok: false, error: "We could not reach the server. Try again." }));
    if (r.ok) setCart(r.data);
    setNotice(r.ok ? (r.message ?? "") : r.error);
    done(r);
  })), []);
  const openCart = useCallback(() => dialog.current?.showModal(), []);
  const value = useMemo<Ctx>(() => ({
    cart, me, busy, notice, refresh, openCart,
    add: async (i, open = true) => { const r = await mutate(() => addToCart(i)); if (r.ok && open) dialog.current?.showModal(); return r; },
    update: (i) => mutate(() => updateCartItem(i)),
  }), [cart, me, busy, notice, refresh, openCart, mutate]);
  return <CartCtx value={value}>{children}<CartDrawer ref={dialog} /><p role="status" aria-live="polite" className="sr-only">{notice}</p></CartCtx>;
}

export function Qty({ value, onChange, min = 1, label, disabled }: { value: number; onChange: (n: number) => void; min?: number; label: string; disabled?: boolean }) {
  const b = "grid h-11 w-11 place-items-center text-xl font-bold disabled:opacity-35 hover:bg-current/10";
  return <div role="group" aria-label={label} className="inline-flex items-center rounded-[3px] shadow-[inset_0_0_0_2px_var(--line)]"><button type="button" className={b} aria-label="One fewer" disabled={disabled || value <= min} onClick={() => onChange(value - 1)}>−</button><output className="w-8 text-center font-bold tabular-nums">{value}</output><button type="button" className={b} aria-label="One more" disabled={disabled || value >= 50} onClick={() => onChange(value + 1)}>+</button></div>;
}

export function CartLines({ onNavigate }: { onNavigate?: () => void }) {
  const { cart, update, busy } = useCart();
  if (!cart) return <p className="py-8">Loading your order.</p>;
  return (
    <ul className={busy ? "opacity-70 transition-opacity" : ""}>
      {cart.lines.map((l) => (
        <li key={l.id} className="grid grid-cols-[5.5rem_1fr] gap-4 border-b-2 border-(--line) py-5">
          <Img url={l.image} alt="" sizes="6rem" className="aspect-[4/5] w-full object-cover" />
          <div className="min-w-0">
            <div className="flex justify-between gap-3"><Link href={`/dish/${l.slug}`} onClick={onNavigate} className="text-lg font-extrabold leading-tight no-underline hover:underline">{l.name}</Link><span className="font-bold tabular-nums">{l.problem ? "" : formatMoney(l.lineTotal, cart.currency)}</span></div>
            {l.options.length > 0 && <p className="mt-1 text-[0.95rem]">{l.options.map((o) => o.name).join(", ")}</p>}
            {l.note && <p className="mt-1 font-reading text-[0.98rem]">Note: {l.note}</p>}
            {l.problem && <p className="field-error mt-1">{l.problem}</p>}
            <div className="mt-3 flex flex-wrap items-center gap-x-4 gap-y-2">
              {!l.problem && <Qty value={l.quantity} label={`Quantity of ${l.name}`} disabled={busy} onChange={(quantity) => update({ itemId: l.id, quantity })} />}
              <Link href={`/dish/${l.slug}?edit=${l.id}`} onClick={onNavigate} className="link py-2 text-[0.95rem] font-semibold">Change</Link>
              <button type="button" disabled={busy} onClick={() => update({ itemId: l.id, quantity: 0 })} className="link py-2 text-[0.95rem] font-semibold">Remove</button>
            </div>
          </div>
        </li>
      ))}
    </ul>
  );
}

function CartDrawer({ ref }: { ref: React.RefObject<HTMLDialogElement | null> }) {
  const { cart } = useCart(), close = () => ref.current?.close();
  return (
    <dialog ref={ref} aria-label="Your order" onClick={(e) => e.target === e.currentTarget && close()} className="drawer m-0 ml-auto h-dvh w-full max-w-[30rem] bg-ivory text-burgundy">
      <div className="flex h-full flex-col">
        <header className="flex items-center justify-between px-6 py-5"><h2 className="text-3xl">Your order</h2><button type="button" onClick={close} className="btn btn-line btn-sm">Close</button></header>
        <div data-native-scroll className="flex-1 overflow-y-auto overscroll-contain px-6">{cart?.lines.length ? <CartLines onNavigate={close} /> : <div className="py-10"><p className="reading mb-6">Nothing here yet. Everything on the menu is cooked to order.</p><Link href="/menu" onClick={close} className="btn">See the menu</Link></div>}</div>
        {cart && cart.lines.length > 0 && <footer className="grid gap-3 border-t-2 border-(--line) p-6"><p className="flex justify-between text-xl font-extrabold"><span>Subtotal</span><span>{formatMoney(cart.subtotal, cart.currency)}</span></p><Link href="/checkout" onClick={close} className="btn">Check out</Link><Link href="/cart" onClick={close} className="link justify-self-center py-1 font-semibold">View full order</Link></footer>}
      </div>
    </dialog>
  );
}
