import { CouponForm } from "@/components/admin/forms";
import { Popup } from "@/components/admin/Popup";
import { Empty, Head, Pill } from "@/components/admin/ui";
import { ActionButton } from "@/components/site/ActionButton";
import { requireStaffPage } from "@/lib/auth";
import { db } from "@/lib/db";
import { formatMoney } from "@/lib/money";
import { getSettings } from "@/lib/settings";
import { deleteCoupon, toggleCoupon } from "@/server/actions/admin";
export const metadata = { title: "Coupons" };
export default async function Coupons() {
  await requireStaffPage("coupons");
  const [rows, { ordering: { currency } }] = await Promise.all([db.coupon.findMany({ orderBy: { createdAt: "desc" } }), getSettings()]);
  return <><Head title="Coupons"><Popup label="New coupon" title="New coupon" className="btn btn-sm"><CouponForm currency={currency} /></Popup></Head>{rows.length ? <div className="overflow-x-auto"><table className="table"><thead><tr><th>Code</th><th>Takes off</th><th>Minimum order</th><th>Used</th><th>Last day</th><th>Status</th><th><span className="sr-only">Actions</span></th></tr></thead><tbody>{rows.map((c) => <tr key={c.id}><td className="text-lg font-extrabold">{c.code}</td><td>{c.percentOff ? `${c.percentOff}%` : formatMoney(c.amountOff ?? 0, currency)}</td><td>{c.minSubtotal ? formatMoney(c.minSubtotal, currency) : "None"}</td><td>{c.uses}{c.maxUses !== null && ` of ${c.maxUses}`}</td><td>{c.expiresAt?.toISOString().slice(0, 10) ?? "None"}</td><td><Pill s={c.active ? "PAID" : "VOID"}>{c.active ? "On" : "Off"}</Pill></td><td><div className="flex gap-2"><ActionButton action={toggleCoupon.bind(null, c.id, !c.active)} className="btn btn-line btn-sm">{c.active ? "Turn off" : "Turn on"}</ActionButton><ActionButton action={deleteCoupon.bind(null, c.id)} confirm={`Delete ${c.code}?`} className="btn btn-line btn-sm">Delete</ActionButton></div></td></tr>)}</tbody></table></div> : <Empty>No coupons yet. Codes you create work at checkout straight away.</Empty>}</>;
}
