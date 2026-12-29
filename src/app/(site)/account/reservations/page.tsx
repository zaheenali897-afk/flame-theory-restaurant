import Link from "next/link";
import { ActionButton } from "@/components/site/ActionButton";
import { requireUser } from "@/lib/auth";
import { db } from "@/lib/db";
import { RES_LABEL } from "@/lib/order-flow";
import { prettyDate, prettyTime } from "@/lib/schedule";
import { cancelMyReservation } from "@/server/actions/guest";
export default async function Page() {
  const user = await requireUser("/account/reservations");
  const list = await db.reservation.findMany({ where: { userId: user.id }, orderBy: [{ date: "desc" }, { time: "desc" }], take: 100 });
  if (!list.length) return <div><p className="reading mb-6">No bookings yet.</p><Link href="/reservations" className="btn">Book a table</Link></div>;
  return <ul>{list.map((r) => <li key={r.id} className="grid gap-3 border-t-2 border-(--line) py-6 last:border-b-2 md:grid-cols-[1fr_auto_auto] md:items-center md:gap-8"><div><strong className="text-2xl">{prettyDate(r.date, { weekday: "long", day: "numeric", month: "long" })}, {prettyTime(r.time)}</strong><p>{r.guests} {r.guests === 1 ? "guest" : "guests"}{r.requests && `. ${r.requests}`}</p></div><span className="font-bold">{RES_LABEL[r.status]}</span>{["PENDING", "CONFIRMED"].includes(r.status) && <ActionButton action={cancelMyReservation.bind(null, r.id)} confirm="Cancel this booking?" className="btn btn-line btn-sm">Cancel booking</ActionButton>}</li>)}</ul>;
}
