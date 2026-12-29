import "server-only";
import { cookies } from "next/headers";
import { db } from "./db";
import { getUser } from "./auth";
import { newToken, sha256 } from "./crypto";
import { getSettings } from "./settings";
import { orderTotals, priceLine } from "./pricing";
import type { Prisma } from "@/generated/prisma/client";

const COOKIE = "ft_cart";
export const cartInclude = { items: { orderBy: { createdAt: "asc" }, include: { product: { include: { images: { orderBy: { position: "asc" }, take: 1 }, optionGroups: { orderBy: { position: "asc" }, include: { choices: { orderBy: { position: "asc" } } } } } } } } } satisfies Prisma.CartInclude;

/** The caller's own cart: by account when signed in, by random cookie otherwise. */
async function cartWhere(): Promise<Prisma.CartWhereUniqueInput | null> {
  const user = await getUser();
  if (user) return { userId: user.id };
  const token = (await cookies()).get(COOKIE)?.value;
  return token ? { tokenHash: sha256(token) } : null;
}

export async function findCart() {
  const where = await cartWhere();
  return where && db.cart.findUnique({ where, include: cartInclude });
}

export async function ensureCart() {
  const user = await getUser();
  if (user) return db.cart.upsert({ where: { userId: user.id }, create: { userId: user.id }, update: {} });
  const jar = await cookies();
  const token = jar.get(COOKIE)?.value ?? newToken();
  jar.set(COOKIE, token, { httpOnly: true, secure: process.env.NODE_ENV === "production" && !process.env.INSECURE_COOKIES, sameSite: "lax", path: "/", maxAge: 60 * 864e2 });
  return db.cart.upsert({ where: { tokenHash: sha256(token) }, create: { tokenHash: sha256(token) }, update: {} });
}

/** On login the guest cart is folded into the account's saved cart. */
export async function adoptGuestCart(userId: string) {
  const jar = await cookies();
  const token = jar.get(COOKIE)?.value;
  if (!token) return;
  await db.$transaction(async (tx) => {
    const guest = await tx.cart.findUnique({ where: { tokenHash: sha256(token) } });
    if (!guest) return;
    const mine = await tx.cart.upsert({ where: { userId }, create: { userId }, update: {} });
    await tx.cartItem.updateMany({ where: { cartId: guest.id }, data: { cartId: mine.id } });
    await tx.cart.delete({ where: { id: guest.id } });
  });
  jar.delete(COOKIE);
}

type CartRow = NonNullable<Awaited<ReturnType<typeof findCart>>>;
export function priceCart(cart: CartRow | null) {
  const lines = (cart?.items ?? []).map((i) => {
    const p = priceLine(i.product, i.choiceIds);
    return {
      id: i.id, productId: i.productId, slug: i.product.slug, name: i.product.name, image: i.product.images[0]?.url ?? "", quantity: i.quantity, note: i.note, choiceIds: i.choiceIds,
      unitPrice: p.ok ? p.unitPrice : 0, lineTotal: p.ok ? p.unitPrice * i.quantity : 0, options: p.ok ? p.options : [], problem: p.ok ? null : p.error,
    };
  });
  return { lines, subtotal: lines.reduce((n, l) => n + l.lineTotal, 0), count: lines.reduce((n, l) => n + l.quantity, 0) };
}

export async function cartView() {
  const [cart, settings] = await Promise.all([findCart(), getSettings()]);
  const priced = priceCart(cart);
  const o = settings.ordering;
  return { ...priced, currency: o.currency, estimate: { delivery: orderTotals(priced.subtotal, 0, true, o), pickup: orderTotals(priced.subtotal, 0, false, o) } };
}
export type CartView = Awaited<ReturnType<typeof cartView>>;
