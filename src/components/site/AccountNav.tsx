"use client";
import Link from "next/link";
import { usePathname } from "next/navigation";
const LINKS = [["/account", "Details"], ["/account/orders", "Orders"], ["/account/reservations", "Bookings"], ["/account/reviews", "Reviews"]];
export function AccountNav() { const path = usePathname(); return <nav aria-label="Account" className="flex flex-wrap gap-2">{LINKS.map(([h, l]) => <Link key={h} href={h} aria-current={path === h ? "page" : undefined} className="chip no-underline">{l}</Link>)}</nav>; }
