import { notFound } from "next/navigation";
import { Head, Pill, when } from "@/components/admin/ui";
import { OrderDetails } from "@/components/shop/OrderDetails";
import { ActionButton } from "@/components/site/ActionButton";
import { requireStaffPage } from "@/lib/auth";
import { db } from "@/lib/db";
import { nextStatuses, STATUS_LABEL } from "@/lib/order-flow";
import { getSettings } from "@/lib/settings";
import { setOrderStatus, setPayment } from "@/server/actions/admin";
export const metadata = { title: "Order" };
export default async function OrderPage({ params }: { params: Promise<{ id: string }> }) {
  await requireStaffPage("orders");
  const [o, { hours }] = await Promise.all([db.order.findUnique({ where: { id: (await params).id }, include: { items: true, payment: true, events: { orderBy: { createdAt: "asc" } } } }), getSettings()]);
  if (!o) notFound();
  const next = nextStatuses(o.status, o.fulfilment), pay = o.payment;
  return (
    <>
      <Head title={`Order ${o.number}`} back={{ href: "/admin/orders", label: "All orders" }}><Pill s={o.status}>{STATUS_LABEL[o.status]}</Pill></Head>
      <div className="grid items-start gap-8 lg:grid-cols-[1.4fr_1fr]"><div className="panel"><OrderDetails o={o} /></div>
        <div className="grid gap-6">
          {next.length > 0 && <section className="panel"><h2 className="mb-4">Move this order</h2><div className="flex flex-wrap gap-2">{next.map((s, i) => <ActionButton key={s} action={setOrderStatus.bind(null, o.id, s, "")} confirm={s === "CANCELLED" ? `Cancel order ${o.number}?` : undefined} className={`btn btn-sm ${i === 0 ? "" : "btn-line"}`}>{s === "CANCELLED" ? "Cancel order" : STATUS_LABEL[s]}</ActionButton>)}</div></section>}
          {pay && <section className="panel"><h2 className="mb-4">Payment</h2><div className="flex flex-wrap items-center gap-2"><Pill s={pay.status}>{pay.status.toLowerCase()}</Pill>{pay.status === "UNPAID" && <ActionButton action={setPayment.bind(null, o.id, "PAID")}>Mark as paid</ActionButton>}{pay.status === "PAID" && <><ActionButton action={setPayment.bind(null, o.id, "UNPAID")} className="btn btn-line btn-sm">Mark as unpaid</ActionButton><ActionButton action={setPayment.bind(null, o.id, "REFUNDED")} confirm="Record this order as refunded? Give the money back yourself first." className="btn btn-line btn-sm">Record refund</ActionButton></>}</div></section>}
          <section className="panel"><h2 className="mb-3">Customer</h2><p>{o.name}<br /><a href={`tel:${o.phone}`} className="link">{o.phone}</a><br /><a href={`mailto:${o.email}`} className="link">{o.email}</a></p>{o.cancelReason && <p className="mt-3">{o.cancelReason}</p>}</section>
          <section className="panel"><h2 className="mb-3">History</h2><ol className="grid gap-1.5">{o.events.map((e) => <li key={e.id} className="flex justify-between gap-4"><span>{STATUS_LABEL[e.status]}</span><time>{when(e.createdAt, hours.timezone)}</time></li>)}</ol></section>
        </div></div>
    </>
  );
}
