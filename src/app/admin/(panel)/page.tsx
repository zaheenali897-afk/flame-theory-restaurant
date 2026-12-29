import Link from "next/link";
import { Head, Pill, when, type Query } from "@/components/admin/ui";
import { requireStaffPage } from "@/lib/auth";
import { db } from "@/lib/db";
import { formatMoney } from "@/lib/money";
import { RES_LABEL, STATUS_LABEL } from "@/lib/order-flow";
import { can } from "@/lib/permissions";
import { addDays, localNow, prettyDate, prettyTime } from "@/lib/schedule";
import { readSettings } from "@/lib/settings";
import { storageDriver } from "@/lib/storage";
import { emailConfigured } from "@/lib/email";
export const metadata = { title: "Overview" };

const DAYS = 14;
export default async function Overview({ searchParams }: Query) {
  const user = await requireStaffPage(), { denied } = await searchParams, money = can(user.role, "customers"), s = await readSettings();
  const tz = s.hours.timezone, cur = s.ordering.currency, today = localNow(tz).date, from = addDays(today, 1 - DAYS);
  const [sales, byStatus, customers, popular, orders, reviews, bookings, upcoming] = await Promise.all([
    // Sales count completed orders in the current currency, on the restaurant's own calendar.
    db.$queryRaw<{ day: string; n: bigint; total: bigint }[]>`SELECT to_char("createdAt" AT TIME ZONE 'UTC' AT TIME ZONE ${tz}, 'YYYY-MM-DD') AS day, count(*) AS n, sum(total) AS total FROM "Order" WHERE status = 'COMPLETED' AND currency = ${cur} GROUP BY 1`,
    db.order.groupBy({ by: ["status"], _count: true }), db.user.count({ where: { role: "CUSTOMER" } }),
    db.$queryRaw<{ name: string; qty: bigint }[]>`SELECT i.name, sum(i.quantity) AS qty FROM "OrderItem" i JOIN "Order" o ON o.id = i."orderId" WHERE o.status <> 'CANCELLED' GROUP BY i.name ORDER BY qty DESC, i.name LIMIT 6`,
    db.order.findMany({ orderBy: { createdAt: "desc" }, take: 6 }), db.review.findMany({ orderBy: { createdAt: "desc" }, take: 4, include: { product: { select: { name: true } } } }),
    db.reservation.groupBy({ by: ["status"], where: { date: { gte: today } }, _count: true, _sum: { guests: true } }), db.reservation.findMany({ where: { date: { gte: today }, status: { in: ["PENDING", "CONFIRMED"] } }, orderBy: [{ date: "asc" }, { time: "asc" }], take: 6 }),
  ]);
  const count = (...st: string[]) => byStatus.filter((b) => st.includes(b.status)).reduce((n, b) => n + b._count, 0);
  const sum = (rows: typeof sales) => rows.reduce((n, r) => n + Number(r.total), 0), done = sales.reduce((n, r) => n + Number(r.n), 0);
  const days = Array.from({ length: DAYS }, (_, i) => { const day = addDays(from, i), r = sales.find((x) => x.day === day); return { day, total: Number(r?.total ?? 0), n: Number(r?.n ?? 0) }; }), top = Math.max(...days.map((d) => d.total));
  const seats = bookings.filter((b) => b.status === "PENDING" || b.status === "CONFIRMED").reduce((n, b) => n + (b._sum.guests ?? 0), 0);
  const c = s.contact, setup = can(user.role, "settings") ? ([[!c.address, "Add your address", "/admin/settings"], [!c.phone && !c.email, "Add a phone number or email", "/admin/settings"], [tz === "UTC", "Set your timezone, so opening hours are right", "/admin/settings?tab=hours"], [!emailConfigured(), "Email is not connected, so order confirmations and password resets are not sent", ""], [storageDriver() === "database", "Image uploads are kept in the database until Supabase is connected", ""]] as [boolean, string, string][]).filter(([x]) => x) : [];
  const stats: [string, string | number, string?][] = [["Orders", byStatus.reduce((n, b) => n + b._count, 0), "/admin/orders"], ["Waiting for you", count("PENDING"), "/admin/orders?status=PENDING"], ["In progress", count("CONFIRMED", "PREPARING", "READY", "OUT_FOR_DELIVERY"), "/admin/orders?status=ACTIVE"], ["Completed", count("COMPLETED"), "/admin/orders?status=COMPLETED"],
    ...(money ? ([["Revenue", formatMoney(sum(sales), cur)], ["Average order", done ? formatMoney(Math.round(sum(sales) / done), cur) : "None yet"], ["Customers", customers, "/admin/customers"]] as [string, string | number, string?][]) : []), ["Seats booked ahead", seats, "/admin/reservations"]];
  return (
    <>
      <Head title="Overview" />
      {denied && <p role="alert" className="panel mb-6 font-semibold">Your role does not include that page. Ask an owner to change it.</p>}
      {setup.length > 0 && <section className="mb-8 bg-blush p-5"><h2 className="mb-3">Before you open</h2><ul className="grid gap-1.5">{setup.map(([, t, h]) => <li key={t}>{h ? <Link href={h} className="link font-semibold">{t}</Link> : t}</li>)}</ul></section>}
      <dl className="grid grid-cols-2 gap-px overflow-hidden rounded-[3px] border border-(--line) bg-(--line) md:grid-cols-4">{stats.map(([l, v, h]) => <div key={l} className="relative bg-ivory p-4"><dt className="text-[0.9rem]">{h ? <Link href={h} className="no-underline after:absolute after:inset-0 hover:underline">{l}</Link> : l}</dt><dd className="mt-1 text-3xl font-extrabold tabular-nums">{v}</dd></div>)}</dl>
      {money && <section className="mt-10"><h2>Sales, last {DAYS} days</h2><p className="mt-1">{formatMoney(sum(sales.filter((r) => r.day >= from)), cur)} from completed orders. Today {formatMoney(days[DAYS - 1].total, cur)}.</p>
        {top > 0 && <ol className="mt-5 flex h-48 items-end gap-1.5 border-b-2 border-burgundy">{days.map((d) => <li key={d.day} className="group relative flex h-full flex-1 flex-col justify-end" tabIndex={0} aria-label={`${prettyDate(d.day)}: ${formatMoney(d.total, cur)}, ${d.n} orders`}><span className="mx-auto block w-full max-w-7 rounded-t-[4px] bg-tomato" style={{ height: `${(d.total / top) * 88}%` }} /><span className="pointer-events-none absolute bottom-full left-1/2 z-10 hidden -translate-x-1/2 whitespace-nowrap rounded-[3px] bg-burgundy px-2.5 py-1.5 text-sm text-ivory group-hover:block group-focus:block">{prettyDate(d.day)}<br />{formatMoney(d.total, cur)}, {d.n} {d.n === 1 ? "order" : "orders"}</span></li>)}</ol>}
        {top > 0 && <p className="mt-1.5 flex justify-between text-sm"><span>{prettyDate(from)}</span><span>Today</span></p>}
        {top > 0 && <details className="mt-3"><summary className="font-semibold">Show as a table</summary><table className="table mt-2 max-w-md"><thead><tr><th>Day</th><th>Orders</th><th>Sales</th></tr></thead><tbody>{days.map((d) => <tr key={d.day}><td>{prettyDate(d.day)}</td><td>{d.n}</td><td className="tabular-nums">{formatMoney(d.total, cur)}</td></tr>)}</tbody></table></details>}</section>}
      <div className="mt-10 grid gap-10 xl:grid-cols-[1.5fr_1fr]">
        <section><h2 className="mb-3">Latest orders</h2>{orders.length ? <div className="overflow-x-auto"><table className="table"><tbody>{orders.map((o) => <tr key={o.id}><td><Link href={`/admin/orders/${o.id}`} className="link font-bold">{o.number}</Link></td><td>{o.name}</td><td className="max-sm:hidden">{when(o.createdAt, tz)}</td><td className="tabular-nums">{formatMoney(o.total, o.currency)}</td><td><Pill s={o.status}>{STATUS_LABEL[o.status]}</Pill></td></tr>)}</tbody></table></div> : <p>No orders yet. They appear here as soon as someone checks out.</p>}</section>
        <section><h2 className="mb-3">Most ordered</h2>{popular.length ? <ol className="grid gap-2">{popular.map((p) => <li key={p.name} className="flex justify-between border-t border-(--line) pt-2"><span className="font-semibold">{p.name}</span><span className="tabular-nums">{Number(p.qty)}</span></li>)}</ol> : <p>Nothing ordered yet.</p>}</section>
        <section><h2 className="mb-3">Next bookings</h2>{upcoming.length ? <div className="overflow-x-auto"><table className="table"><tbody>{upcoming.map((r) => <tr key={r.id}><td className="font-bold">{prettyDate(r.date)}, {prettyTime(r.time)}</td><td>{r.name}</td><td>{r.guests} {r.guests === 1 ? "guest" : "guests"}</td><td><Pill s={r.status}>{RES_LABEL[r.status]}</Pill></td></tr>)}</tbody></table></div> : <p>No bookings ahead.</p>}</section>
        <section><h2 className="mb-3">Latest reviews</h2>{reviews.length ? <ul className="grid gap-3">{reviews.map((r) => <li key={r.id} className="border-t border-(--line) pt-3"><p className="font-semibold">{r.rating} out of 5, {r.product?.name ?? "the restaurant"}</p><p className="line-clamp-2">{r.body}</p></li>)}</ul> : <p>No reviews yet.</p>}</section>
      </div>
    </>
  );
}
