import { ResetLink, RoleForm } from "@/components/admin/forms";
import { Popup } from "@/components/admin/Popup";
import { Head, when } from "@/components/admin/ui";
import { requireStaffPage } from "@/lib/auth";
import { db } from "@/lib/db";
import { getSettings } from "@/lib/settings";
export const metadata = { title: "Team" };
export default async function Team() {
  await requireStaffPage("team");
  const [staff, log, { hours }] = await Promise.all([db.user.findMany({ where: { role: { not: "CUSTOMER" } }, orderBy: { createdAt: "asc" }, select: { id: true, email: true, role: true, profile: { select: { name: true } } } }), db.auditLog.findMany({ orderBy: { createdAt: "desc" }, take: 60, include: { user: { select: { email: true } } } }), getSettings()]);
  return (
    <>
      <Head title="Team" />
      <section className="panel mb-8"><h2 className="mb-2">Give someone access</h2><p className="mb-4 max-w-[70ch]">They sign up on the website first. Staff handle orders, bookings and reviews. Managers also run the menu, pages, images, customers and coupons. Owners can do everything.</p><RoleForm /></section>
      <div className="mb-10 overflow-x-auto"><table className="table"><thead><tr><th>Person</th><th>Role</th><th><span className="sr-only">Actions</span></th></tr></thead><tbody>{staff.map((u) => <tr key={u.id}><td><strong>{u.profile?.name}</strong><br />{u.email}</td><td>{u.role.charAt(0) + u.role.slice(1).toLowerCase()}</td><td><Popup label="Reset password" title={`Reset password for ${u.email}`}><ResetLink userId={u.id} /></Popup></td></tr>)}</tbody></table></div>
      <section><h2 className="mb-3">Recent activity</h2><div className="overflow-x-auto"><table className="table"><tbody>{log.map((l) => <tr key={l.id}><td className="whitespace-nowrap">{when(l.createdAt, hours.timezone)}</td><td>{l.user?.email ?? "Removed account"}</td><td className="font-semibold">{l.action}</td><td className="break-all">{l.target}</td></tr>)}</tbody></table></div></section>
    </>
  );
}
