import Link from "next/link";
import { Empty, Head, one, pageNo, Pager, Pill, Search, when, type Query } from "@/components/admin/ui";
import type { Prisma } from "@/generated/prisma/client";
import { requireStaffPage } from "@/lib/auth";
import { db } from "@/lib/db";
import { getSettings } from "@/lib/settings";
export const metadata = { title: "Customers" };
const SIZE = 40;
export default async function Customers({ searchParams }: Query) {
  await requireStaffPage("customers");
  const sp = await searchParams, q = one(sp.q), page = pageNo(sp.page);
  const where: Prisma.UserWhereInput = { role: "CUSTOMER", ...(q && { OR: [{ email: { contains: q, mode: "insensitive" } }, { profile: { name: { contains: q, mode: "insensitive" } } }, { profile: { phone: { contains: q } } }] }) };
  const [rows, total, { hours }] = await Promise.all([db.user.findMany({ where, orderBy: { createdAt: "desc" }, take: SIZE, skip: (page - 1) * SIZE, select: { id: true, email: true, createdAt: true, restrictedAt: true, profile: true, _count: { select: { orders: true, reservations: true, reviews: true } } } }), db.user.count({ where }), getSettings()]);
  return <><Head title="Customers" /><Search q={q} label="Name, email or phone" />{rows.length ? <div className="overflow-x-auto"><table className="table"><thead><tr><th>Customer</th><th>Joined</th><th>Orders</th><th>Bookings</th><th>Reviews</th><th>Status</th></tr></thead><tbody>{rows.map((u) => <tr key={u.id}><td><Link href={`/admin/customers/${u.id}`} className="link font-bold">{u.profile?.name || u.email}</Link><br />{u.email}</td><td>{when(u.createdAt, hours.timezone)}</td><td>{u._count.orders}</td><td>{u._count.reservations}</td><td>{u._count.reviews}</td><td>{u.restrictedAt ? <Pill s="CANCELLED">Restricted</Pill> : <Pill s="PAID">Active</Pill>}</td></tr>)}</tbody></table></div> : <Empty>{q ? "No customers match." : "No one has signed up yet."}</Empty>}<Pager page={page} total={total} size={SIZE} href={(p) => `/admin/customers?${new URLSearchParams({ q, page: String(p) })}`} /></>;
}
