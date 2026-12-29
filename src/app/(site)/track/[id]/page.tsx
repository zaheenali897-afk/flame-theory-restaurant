import { notFound } from "next/navigation";
import { OrderDetails } from "@/components/shop/OrderDetails";
import { OrderProgress } from "@/components/shop/OrderProgress";
import { ActionButton } from "@/components/site/ActionButton";
import { Shell } from "@/components/site/Shell";
import { getUser } from "@/lib/auth";
import { sha256 } from "@/lib/crypto";
import { db } from "@/lib/db";
import { cancelMyOrder } from "@/server/actions/shop";

export const metadata = { title: "Your order", robots: { index: false }, referrer: "no-referrer" as const };

/** Opens for the customer who placed it, or for whoever holds the private link. Everyone else gets a 404. */
export default async function TrackOrder({ params, searchParams }: { params: Promise<{ id: string }>; searchParams: Promise<{ key?: string }> }) {
  const [{ id }, { key }, user] = await Promise.all([params, searchParams, getUser()]);
  const o = await db.order.findUnique({ where: { id }, include: { items: true, payment: true, events: { orderBy: { createdAt: "asc" } } } });
  const mine = Boolean(user && o?.userId === user.id);
  if (!o || !(mine || (typeof key === "string" && sha256(key) === o.accessHash))) notFound();
  return (
    <Shell title={`Order ${o.number}`} intro={o.status === "PENDING" ? "We have your order. The kitchen will confirm it shortly, and this page updates by itself." : o.cancelReason || undefined}>
      <div className="grid gap-12 lg:grid-cols-2 lg:gap-20"><div><OrderProgress live o={{ status: o.status, fulfilment: o.fulfilment, events: o.events.map((e) => ({ status: e.status, at: e.createdAt.toISOString() })) }} />
        {mine && o.status === "PENDING" && <ActionButton action={cancelMyOrder.bind(null, o.id)} confirm="Cancel this order?" className="btn btn-line mt-6">Cancel order</ActionButton>}</div><OrderDetails o={o} /></div>
    </Shell>
  );
}
