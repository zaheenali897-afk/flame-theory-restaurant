import { AdminNav, type NavItem } from "@/components/admin/Nav";
import { requireStaffPage } from "@/lib/auth";
import { db } from "@/lib/db";
import { can, type Permission } from "@/lib/permissions";
import { getSettings } from "@/lib/settings";

export const metadata = { title: { default: "Admin", template: "%s | Admin" }, robots: { index: false } };
export default async function PanelLayout({ children }: { children: React.ReactNode }) {
  const user = await requireStaffPage();
  const [{ brand }, orders, bookings, reviews, messages] = await Promise.all([getSettings(), db.order.count({ where: { status: "PENDING" } }), db.reservation.count({ where: { status: "PENDING" } }), db.review.count({ where: { status: "PENDING" } }), db.contactMessage.count({ where: { readAt: null } })]);
  const show = (items: (NavItem & { p?: Permission })[]) => items.filter((i) => !i.p || can(user.role, i.p)).map(({ href, label, count }) => ({ href, label, count }));
  const groups = [
    show([{ href: "/admin", label: "Overview" }, { href: "/admin/orders", label: "Orders", count: orders, p: "orders" }, { href: "/admin/reservations", label: "Bookings", count: bookings, p: "reservations" }, { href: "/admin/reviews", label: "Reviews", count: reviews, p: "reviews" }]),
    show([{ href: "/admin/menu", label: "Dishes", p: "menu" }, { href: "/admin/menu/categories", label: "Categories", p: "menu" }, { href: "/admin/coupons", label: "Coupons", p: "coupons" }]),
    show([{ href: "/admin/pages", label: "Pages", p: "content" }, { href: "/admin/blog", label: "Blog", p: "content" }, { href: "/admin/media", label: "Images", p: "media" }]),
    show([{ href: "/admin/customers", label: "Customers", p: "customers" }, { href: "/admin/messages", label: "Messages", count: messages, p: "customers" }]),
    show([{ href: "/admin/settings", label: "Settings", p: "settings" }, { href: "/admin/team", label: "Team", p: "team" }]),
  ];
  return <div className="admin min-h-dvh lg:flex"><AdminNav groups={groups} brand={brand.name} who={`${user.profile?.name ?? user.email}, ${user.role.toLowerCase()}`} /><main className="min-w-0 flex-1 px-4 pb-24 pt-7 sm:px-8 lg:px-10 lg:pt-10">{children}</main></div>;
}
