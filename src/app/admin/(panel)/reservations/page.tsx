import { ReservationForm } from "@/components/admin/forms";
import { Popup } from "@/components/admin/Popup";
import { Empty, Head, one, pageNo, Pager, Pill, Search, Tabs, type Query } from "@/components/admin/ui";
import { ActionButton } from "@/components/site/ActionButton";
import type { Prisma } from "@/generated/prisma/client";
import { requireStaffPage } from "@/lib/auth";
import { db } from "@/lib/db";
import { nextReservation, RES_LABEL } from "@/lib/order-flow";
import { localNow, prettyDate, prettyTime } from "@/lib/schedule";
import { getSettings } from "@/lib/settings";
import { setReservationStatus } from "@/server/actions/admin";
export const metadata = { title: "Bookings" };
const SIZE = 30, VERB = { CONFIRMED: "Confirm", REJECTED: "Decline", SEATED: "Seat", COMPLETED: "Finish", CANCELLED: "Cancel", NO_SHOW: "No-show", PENDING: "Pending" };
export default async function Reservations({ searchParams }: Query) {
  await requireStaffPage("reservations");
  const sp = await searchParams, view = one(sp.view) || "upcoming", q = one(sp.q), page = pageNo(sp.page), today = localNow((await getSettings()).hours.timezone).date;
  const base: Prisma.ReservationWhereInput = view === "today" ? { date: today } : view === "pending" ? { status: "PENDING" } : view === "past" ? { date: { lt: today } } : { date: { gte: today } };
  const where: Prisma.ReservationWhereInput = { ...base, ...(q && { OR: [{ name: { contains: q, mode: "insensitive" } }, { email: { contains: q, mode: "insensitive" } }, { phone: { contains: q } }] }) }, dir = view === "past" ? "desc" : "asc";
  const [rows, total, pending] = await Promise.all([db.reservation.findMany({ where, orderBy: [{ date: dir }, { time: dir }], take: SIZE, skip: (page - 1) * SIZE }), db.reservation.count({ where }), db.reservation.count({ where: { status: "PENDING" } })]);
  return (
    <>
      <Head title="Bookings" /><Tabs active={view} href={(v) => `/admin/reservations?view=${v}`} items={[{ v: "upcoming", l: "Upcoming" }, { v: "today", l: "Today" }, { v: "pending", l: "Pending", n: pending }, { v: "past", l: "Past" }]} /><Search q={q} label="Name, email or phone" hidden={{ view }} />
      {rows.length ? <div className="overflow-x-auto"><table className="table"><thead><tr><th>When</th><th>Guest</th><th>Party</th><th>Notes</th><th>Status</th><th><span className="sr-only">Actions</span></th></tr></thead><tbody>{rows.map((r) => <tr key={r.id}><td className="whitespace-nowrap font-bold">{prettyDate(r.date)}<br />{prettyTime(r.time)}</td><td><strong>{r.name}</strong><br />{r.phone}<br />{r.email}</td><td className="text-xl font-extrabold">{r.guests}</td><td className="max-w-64">{r.requests}{r.adminNote && <span className="block font-semibold">Staff: {r.adminNote}</span>}</td><td><Pill s={r.status}>{RES_LABEL[r.status]}</Pill></td><td><div className="flex flex-wrap gap-2">{nextReservation(r.status).map((s, i) => <ActionButton key={s} action={setReservationStatus.bind(null, r.id, s)} confirm={s === "REJECTED" || s === "CANCELLED" ? `${VERB[s]} this booking? Let ${r.name} know.` : undefined} className={`btn btn-sm ${i ? "btn-line" : ""}`}>{VERB[s]}</ActionButton>)}<Popup label="Edit" title="Edit booking"><ReservationForm r={r} /></Popup></div></td></tr>)}</tbody></table></div> : <Empty>No bookings here.</Empty>}
      <Pager page={page} total={total} size={SIZE} href={(p) => `/admin/reservations?${new URLSearchParams({ view, q, page: String(p) })}`} />
    </>
  );
}
