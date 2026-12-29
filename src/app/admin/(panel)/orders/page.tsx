import Link from "next/link";
import { LiveRefresh } from "@/components/admin/LiveRefresh";
import { Empty, Head, one, pageNo, Pager, Pill, Search, Tabs, when, type Query } from "@/components/admin/ui";
import type { Prisma } from "@/generated/prisma/client";
import { OrderStatus } from "@/generated/prisma/enums";
import { requireStaffPage } from "@/lib/auth";
import { db } from "@/lib/db";
import { formatMoney } from "@/lib/money";
import { STATUS_LABEL } from "@/lib/order-flow";
import { getSettings } from "@/lib/settings";
export const metadata = { title: "Orders" };
const ACTIVE: OrderStatus[] = ["CONFIRMED", "PREPARING", "READY", "OUT_FOR_DELIVERY"], SIZE = 30;

export default async function Orders({ searchParams }: Query) {
  await requireStaffPage("orders");
  const sp = await searchParams, status = one(sp.status), q = one(sp.q), page = pageNo(sp.page), n = Number(q);
  const where: Prisma.OrderWhereInput = { ...(status === "ACTIVE" ? { status: { in: ACTIVE } } : status in OrderStatus ? { status: status as OrderStatus } : {}), ...(q && { OR: [...(Number.isInteger(n) && n > 0 && n < 2 ** 31 ? [{ number: n }] : []), { name: { contains: q, mode: "insensitive" } }, { email: { contains: q, mode: "insensitive" } }, { phone: { contains: q } }] }) };
  const [rows, total, counts, { hours }] = await Promise.all([db.order.findMany({ where, orderBy: { createdAt: "desc" }, take: SIZE, skip: (page - 1) * SIZE, include: { payment: true, _count: { select: { items: true } } } }), db.order.count({ where }), db.order.groupBy({ by: ["status"], _count: true }), getSettings()]);
  const c = (...s: string[]) => counts.filter((x) => s.includes(x.status)).reduce((a, x) => a + x._count, 0), href = (p: Record<string, string>) => `/admin/orders?${new URLSearchParams({ ...(status && { status }), ...(q && { q }), ...p })}`;
  return (
    <>
      <Head title="Orders"><LiveRefresh /></Head>
      <Tabs active={status} href={(v) => `/admin/orders${v ? `?status=${v}` : ""}`} items={[{ v: "", l: "All" }, { v: "PENDING", l: "Pending", n: c("PENDING") }, { v: "ACTIVE", l: "In progress", n: c(...ACTIVE) }, { v: "COMPLETED", l: "Completed", n: c("COMPLETED") }, { v: "CANCELLED", l: "Cancelled", n: c("CANCELLED") }]} />
      <Search q={q} label="Order number, name, email or phone" hidden={{ status }} />
      {rows.length ? <div className="overflow-x-auto"><table className="table"><thead><tr><th>Order</th><th>Customer</th><th>Placed</th><th>Type</th><th>Total</th><th>Payment</th><th>Status</th></tr></thead><tbody>{rows.map((o) => <tr key={o.id}><td><Link href={`/admin/orders/${o.id}`} className="link text-lg font-extrabold">{o.number}</Link></td><td><strong>{o.name}</strong><br />{o.phone}</td><td className="whitespace-nowrap">{when(o.createdAt, hours.timezone)}</td><td>{o.fulfilment === "DELIVERY" ? "Delivery" : "Pickup"}</td><td className="tabular-nums">{formatMoney(o.total, o.currency)}</td><td>{o.payment && <Pill s={o.payment.status}>{o.payment.status.charAt(0) + o.payment.status.slice(1).toLowerCase()}</Pill>}</td><td><Pill s={o.status}>{STATUS_LABEL[o.status]}</Pill></td></tr>)}</tbody></table></div> : <Empty>{q || status ? "No orders match." : "No orders yet."}</Empty>}
      <Pager page={page} total={total} size={SIZE} href={(p) => href({ page: String(p) })} />
    </>
  );
}
