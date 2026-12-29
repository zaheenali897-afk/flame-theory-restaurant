"use client";
import Link from "next/link";
import { usePathname } from "next/navigation";
import { useRef } from "react";
import { LogoutButton } from "../site/AuthForms";
import { Wordmark } from "../site/Wordmark";

export type NavItem = { href: string; label: string; count?: number };
export function AdminNav({ groups, brand, who }: { groups: NavItem[][]; brand: string; who: string }) {
  const path = usePathname(), menu = useRef<HTMLDialogElement>(null);
  const on = (h: string) => (h === "/admin" ? path === h : path.startsWith(h) && !(h === "/admin/menu" && path.startsWith("/admin/menu/categories")));
  const body = (
    <>
      <nav aria-label="Admin" className="grid gap-5">{groups.filter((g) => g.length).map((g, i) => <div key={i} className="grid">{g.map((l) => <Link key={l.href} href={l.href} onClick={() => menu.current?.close()} aria-current={on(l.href) ? "page" : undefined} className="flex min-h-10 items-center justify-between rounded-[3px] px-3 font-semibold no-underline hover:bg-ivory/10 aria-[current=page]:bg-ivory aria-[current=page]:text-burgundy">{l.label}{l.count ? <span className="rounded-[3px] bg-tomato px-2 text-sm tabular-nums text-ivory">{l.count}</span> : null}</Link>)}</div>)}</nav>
      <div className="mt-auto grid gap-3 pt-8"><p className="px-3 text-sm">{who}</p><Link href="/" className="btn btn-light btn-sm">View website</Link><LogoutButton /></div>
    </>
  );
  return (
    <>
      <aside className="on-dark sticky top-0 hidden h-dvh w-60 shrink-0 flex-col overflow-y-auto bg-burgundy p-4 text-ivory lg:flex"><Link href="/admin" className="mb-7 px-3 pt-2 no-underline"><Wordmark text={brand} className="text-xl uppercase" /></Link>{body}</aside>
      <div className="on-dark sticky top-0 z-40 flex items-center justify-between bg-burgundy px-4 py-2.5 text-ivory lg:hidden"><Wordmark text={brand} className="text-lg uppercase" /><button type="button" className="btn btn-light btn-sm" onClick={() => menu.current?.showModal()}>Menu</button></div>
      <dialog ref={menu} aria-label="Admin menu" className="drawer on-dark m-0 h-dvh w-full bg-burgundy text-ivory lg:hidden"><div className="flex min-h-full flex-col p-4"><button type="button" className="btn btn-light btn-sm mb-5 self-end" onClick={() => menu.current?.close()}>Close</button>{body}</div></dialog>
    </>
  );
}
