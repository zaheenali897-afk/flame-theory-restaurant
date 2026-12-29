import Link from "next/link";
import { requireUser } from "@/lib/auth";
import { db } from "@/lib/db";
import { formatMoney } from "@/lib/money";
import { STATUS_LABEL } from "@/lib/order-flow";
export default async function Page() {
  const user = await requireUser("/account/orders");
  const orders = await db.order.findMany({ where: { userId: user.id }, orderBy: { createdAt: "desc" }, take: 100, include: { items: { select: { name: true, quantity: true } } } });
  if (!orders.length) return <div><p className="reading mb-6">No orders yet.</p><Link href="/menu" className="btn">See the menu</Link></div>;
  return <ul>{orders.map((o) => <li key={o.id} className="border-t-2 border-(--line) last:border-b-2"><Link href={`/track/${o.id}`} className="grid gap-x-8 gap-y-1 py-6 no-underline hover:bg-blush/40 md:grid-cols-[10rem_1fr_auto_auto] md:items-baseline"><strong className="text-2xl">Order {o.number}</strong><span>{o.items.map((i) => `${i.quantity} × ${i.name}`).join(", ")}<br /><time dateTime={o.createdAt.toISOString()}>{o.createdAt.toLocaleDateString("en-GB", { day: "numeric", month: "long", year: "numeric" })}</time></span><span className="font-bold">{STATUS_LABEL[o.status]}</span><span className="text-xl font-extrabold tabular-nums">{formatMoney(o.total, o.currency)}</span></Link></li>)}</ul>;
}
