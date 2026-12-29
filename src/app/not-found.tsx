import Link from "next/link";
import { Flame } from "@/components/site/Flame";
export const metadata = { title: "Page not found" };
export default function NotFound() {
  return (
    <main className="on-dark relative grid min-h-dvh items-end overflow-hidden bg-burgundy text-ivory">
      <Flame heat={0.04} seed={9} className="absolute inset-0" />
      <div className="relative z-10 px-(--gutter) pb-[clamp(32px,7vw,96px)]"><p className="text-xl font-semibold">404</p><h1 className="heat-in max-w-[11ch] text-[clamp(3.6rem,13vw,13rem)] leading-[0.85]">This one burnt out.</h1><p className="reading mt-6">The page you wanted is not here. The fire still is.</p><div className="mt-8 flex flex-wrap gap-3"><Link href="/menu" className="btn">See the menu</Link><Link href="/" className="btn btn-light">Go home</Link></div></div>
    </main>
  );
}
