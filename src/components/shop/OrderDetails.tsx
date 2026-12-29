import type { Order, OrderItem, Payment } from "@/generated/prisma/client";
import { formatMoney } from "@/lib/money";
import { Img } from "../site/Img";

export const PAY_LABEL = { CASH_ON_DELIVERY: "Cash on delivery", PAY_AT_COUNTER: "Pay at the counter" } as const;
export const PAY_STATUS = { UNPAID: "Not paid yet", PAID: "Paid", REFUNDED: "Refunded", VOID: "Nothing to pay" } as const;
const names = (o: unknown) => (Array.isArray(o) ? (o as { name: string }[]).map((x) => x.name).join(", ") : "");

export function OrderDetails({ o }: { o: Order & { items: OrderItem[]; payment: Payment | null } }) {
  const m = (n: number) => formatMoney(n, o.currency);
  return (
    <div className="grid gap-6">
      <ul>{o.items.map((i) => <li key={i.id} className="grid grid-cols-[4rem_1fr_auto] gap-4 border-t-2 border-(--line) py-4"><Img url={i.image} alt="" sizes="4rem" className="aspect-[4/5] w-full object-cover" /><div><strong className="text-lg">{i.quantity} × {i.name}</strong>{names(i.options) && <p>{names(i.options)}</p>}{i.note && <p className="font-reading">Note: {i.note}</p>}</div><span className="tabular-nums">{m(i.lineTotal)}</span></li>)}</ul>
      <dl className="grid gap-2 border-t-2 border-(--line) pt-4 [&>div]:flex [&>div]:justify-between [&_dd]:tabular-nums"><div><dt>Subtotal</dt><dd>{m(o.subtotal)}</dd></div>{o.discount > 0 && <div><dt>Discount {o.couponCode}</dt><dd>−{m(o.discount)}</dd></div>}{o.deliveryFee > 0 && <div><dt>Delivery</dt><dd>{m(o.deliveryFee)}</dd></div>}{o.tax > 0 && <div><dt>Tax</dt><dd>{m(o.tax)}</dd></div>}<div className="text-2xl font-extrabold"><dt>Total</dt><dd>{m(o.total)}</dd></div></dl>
      <p>{o.payment && `${PAY_LABEL[o.payment.method]}. ${PAY_STATUS[o.payment.status]}.`}</p>
      <address className="not-italic"><strong>{o.fulfilment === "DELIVERY" ? "Delivering to" : "Pickup for"} {o.name}</strong><br />{[o.address, o.city, o.postcode].filter(Boolean).join(", ")}{o.address && <br />}{o.phone}</address>
      {o.notes && <p>Note: {o.notes}</p>}
    </div>
  );
}
