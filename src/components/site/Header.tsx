"use client";
import Link from "next/link";
import { usePathname } from "next/navigation";
import { useEffect, useRef, useState } from "react";
import type { Settings } from "@/lib/settings-schema";
import { src } from "@/lib/image";
import { useCart } from "./Cart";
import { Wordmark } from "./Wordmark";

/** Clear at the top of the page, solid once the page moves, out of the way while reading down. */
export function Header({ settings }: { settings: Pick<Settings, "brand" | "navigation"> }) {
  const path = usePathname(), { cart, me, openCart } = useCart(), menu = useRef<HTMLDialogElement>(null);
  const [onLight, setOnLight] = useState(false), [solid, setSolid] = useState(false), [away, setAway] = useState(false);
  useEffect(() => {
    let last = window.scrollY;
    const on = () => { const y = window.scrollY; setSolid(y > 40); if (Math.abs(y - last) > 6) { setAway(y > last && y > 400); last = y; } };
    on(); window.addEventListener("scroll", on, { passive: true });
    return () => window.removeEventListener("scroll", on);
  }, []);
  // A page may open on a light section; the lettering over it has to follow.
  useEffect(() => { const f = requestAnimationFrame(() => setOnLight(Boolean(document.querySelector("#main > .on-light:first-of-type")))); return () => cancelAnimationFrame(f); }, [path]);
  const { brand, navigation } = settings, clear = !solid && !onLight;
  const logo = brand.logo ? <img src={src(brand.logo, 480)} alt={brand.name} className="h-9 w-auto" /> : <Wordmark text={brand.name} className="text-[1.25rem] uppercase sm:text-[1.6rem]" />;
  const close = () => menu.current?.close();
  return (
    <header className={`fixed inset-x-0 top-0 z-50 transition-[translate,background-color,color] duration-500 ease-(--ease-heat) focus-within:translate-y-0 ${away ? "-translate-y-full" : ""} ${solid ? "border-b border-ivory/10 bg-charcoal/95 text-ivory" : clear ? "bg-linear-to-b from-obsidian/75 to-transparent text-ivory" : "text-obsidian"}`}>
      <div className="flex h-(--header) items-center justify-between gap-3 px-(--gutter) sm:gap-6">
        <Link href="/" className="no-underline" aria-label={`${brand.name}, home`}>{logo}</Link>
        <nav aria-label="Main" className="hidden items-center gap-1 lg:flex">
          {navigation.links.map((l) => <Link key={l.href} href={l.href} aria-current={path === l.href ? "page" : undefined} className="whitespace-nowrap px-2.5 py-3 font-bold no-underline transition-[font-stretch] duration-300 hover:[font-stretch:115%] aria-[current=page]:underline aria-[current=page]:decoration-2 aria-[current=page]:underline-offset-8 xl:px-3.5">{l.label}</Link>)}
        </nav>
        <div className="flex items-center gap-2">
          <Link href={me?.staff ? "/admin" : me ? "/account" : "/login"} className="hidden whitespace-nowrap px-3 py-3 font-bold no-underline hover:underline sm:block">{me?.staff ? "Admin" : me ? "Account" : "Log in"}</Link>
          <button type="button" onClick={openCart} className={`btn btn-sm max-sm:px-3 ${solid || clear ? "btn-light" : ""}`}>Order<span className="tabular-nums" aria-label={`${cart?.count ?? 0} items`}>{cart?.count ?? 0}</span></button>
          <button type="button" onClick={() => menu.current?.showModal()} className="btn btn-line btn-sm max-sm:px-3 lg:hidden">Menu</button>
        </div>
      </div>
      <dialog ref={menu} aria-label="Navigation" className="drawer m-0 h-dvh w-full bg-obsidian text-ivory lg:hidden">
        <div className="on-dark flex h-full flex-col px-(--gutter) pb-8">
          <div className="flex h-(--header) items-center justify-between">{logo}<button type="button" onClick={close} className="btn btn-light btn-sm">Close</button></div>
          <nav aria-label="Mobile" className="my-auto grid">{navigation.links.map((l, i) => <Link key={l.href} href={l.href} onClick={close} className="py-1.5 text-[clamp(2.6rem,13vw,4.5rem)] font-extrabold leading-[1.02] tracking-tight no-underline" style={{ fontStretch: `${66 + i * 13}%` }}>{l.label}</Link>)}</nav>
          <Link href={me ? "/account" : "/login"} onClick={close} className="btn btn-light">{me ? "Your account" : "Log in or sign up"}</Link>
        </div>
      </dialog>
    </header>
  );
}
