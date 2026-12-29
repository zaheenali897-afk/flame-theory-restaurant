import Link from "next/link";
import { notFound } from "next/navigation";
import { ResetLink, RestrictForm } from "@/components/admin/forms";
import { Head, Pill, when } from "@/components/admin/ui";
import { requireStaffPage } from "@/lib/auth";
import { db } from "@/lib/db";
import { formatMoney } from "@/lib/money";
import { RES_LABEL, STATUS_LABEL } from "@/lib/order-flow";
import { prettyDate, prettyTime } from "@/lib/schedule";
import { getSettings } from "@/lib/settings";
export const metadata = { title: "Customer" };
export default async function Customer({ params }: { params: Promise<{ id: string }> }) {
  await requireStaffPage("customers");
  const [u, { hours }] = await Promise.all([db.user.findFirst({ where: { id: (await params).id, role: "CUSTOMER" }, select: { id: true, email: true, createdAt: true, restrictedAt: true, restrictNote: true, profile: true, orders: { orderBy: { createdAt: "desc" }, take: 30 }, reservations: { orderBy: { date: "desc" }, take: 20 } } }), getSettings()]);
  if (!u) notFound();
  const p = u.profile;
  return (
    <>
      <Head title={p?.name || u.email} back={{ href: "/admin/customers", label: "All customers" }}>{u.restrictedAt && <Pill s="CANCELLED">Restricted</Pill>}</Head>
      <div className="grid items-start gap-8 lg:grid-cols-[1.5fr_1fr]">
        <div className="grid gap-8"><section><h2 className="mb-3">Orders</h2>{u.orders.length ? <div className="overflow-x-auto"><table className="table"><tbody>{u.orders.map((o) => <tr key={o.id}><td><Link className="link font-bold" href={`/admin/orders/${o.id}`}>{o.number}</Link></td><td>{when(o.createdAt, hours.timezone)}</td><td>{formatMoney(o.total, o.currency)}</td><td><Pill s={o.status}>{STATUS_LABEL[o.status]}</Pill></td></tr>)}</tbody></table></div> : <p>None yet.</p>}</section><section><h2 className="mb-3">Bookings</h2>{u.reservations.length ? <div className="overflow-x-auto"><table className="table"><tbody>{u.reservations.map((r) => <tr key={r.id}><td className="font-bold">{prettyDate(r.date)}, {prettyTime(r.time)}</td><td>{r.guests} guests</td><td><Pill s={r.status}>{RES_LABEL[r.status]}</Pill></td></tr>)}</tbody></table></div> : <p>None yet.</p>}</section></div>
        <div className="grid gap-6"><section className="panel"><h2 className="mb-3">Details</h2><p>{u.email}<br />{p?.phone}{p?.phone && <br />}{[p?.address, p?.city, p?.postcode].filter(Boolean).join(", ")}</p><p className="mt-2">Joined {when(u.createdAt, hours.timezone)}</p></section><section className="panel"><h2 className="mb-3">Password</h2><ResetLink userId={u.id} /></section><section className="panel"><h2 className="mb-3">Access</h2>{u.restrictNote && <p className="mb-3">Reason: {u.restrictNote}</p>}<RestrictForm userId={u.id} restricted={Boolean(u.restrictedAt)} /></section></div>
      </div>
    </>
  );
}
