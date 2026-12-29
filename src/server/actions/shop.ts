"use server";
import { z } from "zod";
import { db } from "@/lib/db";
import { run, UserError } from "@/lib/action";
import { clientIp, getUser } from "@/lib/auth";
import { cartInclude, cartView, ensureCart, findCart, priceCart } from "@/lib/cart";
import { couponDiscount, orderTotals, priceLine } from "@/lib/pricing";
import { readSettings } from "@/lib/settings";
import { newToken, sha256 } from "@/lib/crypto";
import { rateLimit } from "@/lib/rate-limit";
import { formatMoney } from "@/lib/money";
import { sendEmail, siteUrl } from "@/lib/email";

const id = z.string().min(1).max(40);
const choiceIds = z.array(id).max(40);
const quantity = z.number().int().min(1, "Choose at least 1.").max(50, "For more than 50, call us.");
const note = z.string().trim().max(300).default("");

export async function addToCart(input: { productId: string; choiceIds: string[]; quantity: number; note?: string }) {
  return run(async () => {
    const d = z.object({ productId: id, choiceIds, quantity, note }).parse(input);
    await rateLimit("cart", await clientIp(), 200, 600);
    const product = await db.product.findUnique({ where: { id: d.productId }, include: { optionGroups: { include: { choices: true } } } });
    if (!product) throw new UserError("That dish no longer exists.");
    const price = priceLine(product, d.choiceIds);
    if (!price.ok) throw new UserError(price.error);
    const cart = await ensureCart();
    const key = [...d.choiceIds].sort();
    const items = await db.cartItem.findMany({ where: { cartId: cart.id } });
    const same = items.find((i) => i.productId === d.productId && i.note === d.note && JSON.stringify([...i.choiceIds].sort()) === JSON.stringify(key));
    if (!same && items.length >= 40) throw new UserError("Your cart is full. Check out first, then start another order.");
    if (same) await db.cartItem.update({ where: { id: same.id }, data: { quantity: Math.min(50, same.quantity + d.quantity) } });
    else await db.cartItem.create({ data: { cartId: cart.id, productId: d.productId, quantity: d.quantity, choiceIds: key, note: d.note } });
    return cartView();
  }, "Added to your order.");
}

/** Changes quantity, options or note. Quantity 0 removes the line. Only lines in the caller's own cart match. */
export async function updateCartItem(input: { itemId: string; quantity?: number; choiceIds?: string[]; note?: string }) {
  return run(async () => {
    const d = z.object({ itemId: id, quantity: z.number().int().min(0).max(50).optional(), choiceIds: choiceIds.optional(), note: z.string().trim().max(300).optional() }).parse(input);
    const cart = await findCart();
    const item = cart?.items.find((i) => i.id === d.itemId);
    if (!item) throw new UserError("That item is not in your order any more.");
    if (d.quantity === 0) await db.cartItem.delete({ where: { id: item.id } });
    else {
      if (d.choiceIds) { const p = priceLine(item.product, d.choiceIds); if (!p.ok) throw new UserError(p.error); }
      await db.cartItem.update({ where: { id: item.id }, data: { quantity: d.quantity, choiceIds: d.choiceIds, note: d.note } });
    }
    return cartView();
  });
}

export async function checkCoupon(code: string) {
  return run(async () => {
    await rateLimit("coupon", await clientIp(), 20, 600);
    const [coupon, cart, settings] = await Promise.all([db.coupon.findUnique({ where: { code: z.string().trim().toUpperCase().min(1, "Enter a code.").max(30).parse(code) } }), findCart(), readSettings()]);
    const { subtotal } = priceCart(cart);
    const discount = coupon && couponDiscount(coupon, subtotal);
    if (!coupon || discount === null) throw new UserError(coupon?.active && subtotal < coupon.minSubtotal ? `That code needs an order of ${formatMoney(coupon.minSubtotal, settings.ordering.currency)} or more.` : "That code is not valid.");
    const o = settings.ordering;
    return { code: coupon.code, delivery: orderTotals(subtotal, discount!, true, o), pickup: orderTotals(subtotal, discount!, false, o) };
  });
}

const checkoutSchema = z.object({
  fulfilment: z.enum(["DELIVERY", "PICKUP"]), payment: z.enum(["CASH_ON_DELIVERY", "PAY_AT_COUNTER"]),
  name: z.string().trim().min(1, "Enter your name.").max(80), email: z.email("Enter a valid email address.").max(200).transform((e) => e.toLowerCase()),
  phone: z.string().trim().regex(/^[+\d][\d\s()-]{5,24}$/, "Enter a phone number we can reach you on."),
  address: z.string().trim().max(200).default(""), city: z.string().trim().max(80).default(""), postcode: z.string().trim().max(20).default(""), notes: z.string().trim().max(500).default(""),
  coupon: z.string().trim().toUpperCase().max(30).default(""), seenTotal: z.coerce.number().int(),
}).superRefine((d, ctx) => {
  if (d.fulfilment === "DELIVERY" && !d.address) ctx.addIssue({ code: "custom", path: ["address"], message: "Enter the delivery address." });
  if (d.fulfilment === "DELIVERY" && !d.city) ctx.addIssue({ code: "custom", path: ["city"], message: "Enter the town or city." });
});

/** All prices are recomputed from the database. `seenTotal` only detects that the shopper saw an outdated figure. */
export async function placeOrder(form: FormData) {
  return run(async () => {
    const d = checkoutSchema.parse(Object.fromEntries(form));
    await rateLimit("order", await clientIp(), 12, 3600);
    const [user, mine, settings] = await Promise.all([getUser(), findCart(), readSettings()]);
    const o = settings.ordering;
    if (!o.acceptingOrders) throw new UserError("We are not taking online orders right now.");
    if (d.fulfilment === "DELIVERY" ? !o.delivery : !o.pickup) throw new UserError(`${d.fulfilment === "DELIVERY" ? "Delivery" : "Pickup"} is not available right now.`);
    if (d.payment === "CASH_ON_DELIVERY" ? !o.cashOnDelivery || d.fulfilment !== "DELIVERY" : !o.payAtCounter || d.fulfilment !== "PICKUP") throw new UserError("Choose a payment method that matches how you are getting the food.");
    if (!mine) throw new UserError("Your order is empty.");
    const token = newToken();

    const order = await db.$transaction(async (tx) => {
      // Locking the cart means a double click cannot create two orders.
      await tx.$queryRaw`SELECT id FROM "Cart" WHERE id = ${mine.id} FOR UPDATE`;
      const cart = await tx.cart.findUniqueOrThrow({ where: { id: mine.id }, include: cartInclude });
      const { lines, subtotal } = priceCart(cart);
      if (!lines.length) throw new UserError("Your order is empty. If you just placed one, check your orders.");
      const bad = lines.find((l) => l.problem);
      if (bad) throw new UserError(`${bad.name}: ${bad.problem} Update your order to continue.`);
      if (subtotal < o.minimumOrder) throw new UserError(`The minimum order is ${formatMoney(o.minimumOrder, o.currency)}.`);
      let discount = 0;
      if (d.coupon) {
        const c = await tx.coupon.findUnique({ where: { code: d.coupon } });
        const off = c && couponDiscount(c, subtotal);
        if (!c || off === null) throw new UserError("That code is no longer valid. Remove it to continue.", { coupon: "Not valid" });
        const claimed = await tx.coupon.updateMany({ where: { id: c.id, active: true, ...(c.maxUses !== null && { uses: { lt: c.maxUses } }) }, data: { uses: { increment: 1 } } });
        if (!claimed.count) throw new UserError("That code has just been used up. Remove it to continue.", { coupon: "Used up" });
        discount = off!;
      }
      const t = orderTotals(subtotal, discount, d.fulfilment === "DELIVERY", o);
      if (t.total !== d.seenTotal) throw new UserError(`A price changed while you were ordering. The total is now ${formatMoney(t.total, o.currency)}. Reload the page to review it.`);
      const created = await tx.order.create({
        data: {
          accessHash: sha256(token), userId: user?.id, fulfilment: d.fulfilment, name: d.name, email: d.email, phone: d.phone, notes: d.notes,
          ...(d.fulfilment === "DELIVERY" && { address: d.address, city: d.city, postcode: d.postcode }),
          currency: o.currency, couponCode: d.coupon || null, subtotal: t.subtotal, discount: t.discount, deliveryFee: t.deliveryFee, tax: t.tax, total: t.total,
          items: { create: lines.map((l) => ({ productId: l.productId, name: l.name, image: l.image, unitPrice: l.unitPrice, quantity: l.quantity, lineTotal: l.lineTotal, options: l.options, note: l.note })) },
          events: { create: { status: "PENDING" } }, payment: { create: { method: d.payment, amount: t.total } },
        },
      });
      await tx.cartItem.deleteMany({ where: { cartId: cart.id } });
      return created;
    });
    const url = `/track/${order.id}?key=${token}`;
    await sendEmail(order.email, `${settings.brand.name}: order ${order.number} received`, `Thanks, ${order.name}. We have your order for ${formatMoney(order.total, order.currency)}.\n\nFollow it here: ${siteUrl()}${url}`);
    return { url };
  });
}

/** Customers may cancel their own order only until the kitchen confirms it. */
export async function cancelMyOrder(orderId: string) {
  return run(async () => {
    const user = await getUser();
    if (!user) throw new UserError("Log in to manage your orders.");
    await db.$transaction(async (tx) => {
      const done = await tx.order.updateMany({ where: { id: id.parse(orderId), userId: user.id, status: "PENDING" }, data: { status: "CANCELLED", cancelReason: "Cancelled by customer" } });
      if (!done.count) throw new UserError("This order is already being made, so it cannot be cancelled here. Call us.");
      await tx.orderEvent.create({ data: { orderId, status: "CANCELLED" } });
      await tx.payment.updateMany({ where: { orderId, status: "UNPAID" }, data: { status: "VOID" } });
    });
    return undefined;
  }, "Order cancelled.");
}

/** Order number plus email shows progress only, never contact details. */
export async function lookupOrder(form: FormData) {
  return run(async () => {
    const d = z.object({ number: z.coerce.number({ error: "Enter your order number." }).int().positive("Enter your order number."), email: z.email("Enter the email you ordered with.") }).parse(Object.fromEntries(form));
    await rateLimit("lookup", await clientIp(), 15, 900);
    const o = await db.order.findFirst({ where: { number: d.number, email: d.email.toLowerCase() }, select: { number: true, status: true, fulfilment: true, events: { orderBy: { createdAt: "asc" }, select: { status: true, createdAt: true } } } });
    if (!o) throw new UserError("No order matches that number and email.");
    return { ...o, events: o.events.map((e) => ({ status: e.status, at: e.createdAt.toISOString() })) };
  });
}
