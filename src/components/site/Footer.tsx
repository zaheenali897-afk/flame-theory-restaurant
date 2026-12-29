import Link from "next/link";
import type { Settings } from "@/lib/settings-schema";
import { Flame } from "./Flame";
import { Wordmark } from "./Wordmark";

export function Footer({ settings }: { settings: Settings }) {
  const { brand, contact: c, navigation } = settings;
  const social = ([["Instagram", c.instagram], ["Facebook", c.facebook], ["TikTok", c.tiktok], ["X", c.x]] as const).filter(([, u]) => u);
  const col = "grid content-start gap-2.5 text-lg font-semibold";
  return (
    <footer className="on-dark relative overflow-hidden bg-obsidian text-ivory">
      <div className="wrap relative z-10 grid gap-12 pt-24 md:grid-cols-[1.6fr_1fr_1fr_1fr]">
        <p className="max-w-[16ch] text-4xl font-extrabold leading-none tracking-tight md:text-5xl">{navigation.footerNote}</p>
        <nav aria-label="Footer" className={col}>{navigation.links.map((l) => <Link key={l.href} href={l.href} className="justify-self-start no-underline hover:underline">{l.label}</Link>)}<Link href="/about" className="justify-self-start no-underline hover:underline">About</Link></nav>
        <nav aria-label="Orders" className={col}><Link href="/track" className="justify-self-start no-underline hover:underline">Track an order</Link><Link href="/account" className="justify-self-start no-underline hover:underline">Your account</Link><Link href="/privacy" className="justify-self-start no-underline hover:underline">Privacy</Link><Link href="/terms" className="justify-self-start no-underline hover:underline">Terms</Link><Link href="/refunds" className="justify-self-start no-underline hover:underline">Refunds and cancellations</Link></nav>
        <div className={col}>{(c.address || c.city) && <address className="not-italic">{[c.address, c.city].filter(Boolean).join(", ")}</address>}{c.phone && <a className="link justify-self-start" href={`tel:${c.phone.replace(/[^+\d]/g, "")}`}>{c.phone}</a>}{c.email && <a className="link justify-self-start" href={`mailto:${c.email}`}>{c.email}</a>}{social.map(([n, u]) => <a key={n} href={u} target="_blank" rel="noopener noreferrer" className="link justify-self-start">{n}</a>)}<p className="font-normal">© {new Date().getFullYear()} {brand.name}</p></div>
      </div>
      <div className="relative isolate mt-16 bg-obsidian h-[min(46vw,34rem)]"><Flame heat={0.5} className="absolute inset-0" /><div aria-hidden className="absolute inset-x-0 top-0 h-1/3 bg-linear-to-b from-obsidian to-transparent" /><div aria-hidden className="absolute inset-x-0 bottom-[-0.09em] text-center text-[clamp(2.4rem,12.4vw,16rem)]"><Wordmark text={brand.name} className="uppercase" /></div></div>
    </footer>
  );
}
