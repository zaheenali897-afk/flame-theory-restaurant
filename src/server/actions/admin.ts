"use server";
import { z } from "zod";
import { db } from "@/lib/db";
import { run, UserError } from "@/lib/action";
import { requirePermission } from "@/lib/auth";
import { expire } from "@/lib/settings";
import { settingsSchema, type SettingsKey } from "@/lib/settings-schema";
import { audit, slugify } from "@/lib/admin";
import { nextReservation, nextStatuses } from "@/lib/order-flow";
import { newToken, sha256 } from "@/lib/crypto";
import { siteUrl } from "@/lib/email";
import { SAFE_IMAGE } from "@/lib/image";
import { deleteStored, storeImage } from "@/lib/storage";
import { OrderStatus, ReservationStatus, Role } from "@/generated/prisma/enums";
import type { Prisma } from "@/generated/prisma/client";

const id = z.string().min(1).max(40);
const image = z.union([z.literal(""), z.string().max(400).regex(SAFE_IMAGE, "Choose an image from the library.")]);
const unique = (e: unknown) => typeof e === "object" && e !== null && (e as { code?: string }).code === "P2002";

// ---- orders ----
export async function setOrderStatus(orderId: string, status: OrderStatus, reason = "") {
  return run(async () => {
    const user = await requirePermission("orders");
    const to = z.enum(OrderStatus).parse(status);
    await db.$transaction(async (tx) => {
      const o = await tx.order.findUnique({ where: { id: id.parse(orderId) } });
      if (!o) throw new UserError("Order not found.");
      if (!nextStatuses(o.status, o.fulfilment).includes(to)) throw new UserError("Someone already moved this order. Reload to see where it is.");
      const moved = await tx.order.updateMany({ where: { id: o.id, status: o.status }, data: { status: to, ...(to === "CANCELLED" && { cancelReason: z.string().max(300).parse(reason) }) } });
      if (!moved.count) throw new UserError("Someone already moved this order. Reload to see where it is.");
      await tx.orderEvent.create({ data: { orderId: o.id, status: to } });
      if (to === "CANCELLED") {
        await tx.payment.updateMany({ where: { orderId: o.id, status: "UNPAID" }, data: { status: "VOID" } });
        if (o.couponCode) await tx.coupon.updateMany({ where: { code: o.couponCode, uses: { gt: 0 } }, data: { uses: { decrement: 1 } } });
      }
    });
    await audit(user.id, `order.${to.toLowerCase()}`, orderId);
    return undefined;
  }, "Order updated.");
}

export async function setPayment(orderId: string, status: "PAID" | "UNPAID" | "REFUNDED") {
  return run(async () => {
    const user = await requirePermission("orders");
    const to = z.enum(["PAID", "UNPAID", "REFUNDED"]).parse(status);
    const from = { PAID: ["UNPAID"], UNPAID: ["PAID"], REFUNDED: ["PAID"] } as const;
    const r = await db.payment.updateMany({ where: { orderId: id.parse(orderId), status: { in: [...from[to]] } }, data: { status: to, ...(to !== "REFUNDED" && { paidAt: to === "PAID" ? new Date() : null }) } });
    if (!r.count) throw new UserError("That payment cannot be changed that way.");
    await audit(user.id, `payment.${to.toLowerCase()}`, orderId);
    return undefined;
  }, "Payment updated.");
}

// ---- reservations ----
export async function setReservationStatus(reservationId: string, status: ReservationStatus) {
  return run(async () => {
    const user = await requirePermission("reservations");
    const to = z.enum(ReservationStatus).parse(status);
    const r = await db.reservation.findUnique({ where: { id: id.parse(reservationId) } });
    if (!r || !nextReservation(r.status).includes(to)) throw new UserError("That booking has already changed. Reload to see it.");
    await db.reservation.update({ where: { id: r.id }, data: { status: to } });
    await audit(user.id, `reservation.${to.toLowerCase()}`, r.id);
    return undefined;
  }, "Booking updated.");
}
export async function editReservation(form: FormData) {
  return run(async () => {
    const user = await requirePermission("reservations");
    const d = z.object({ id, date: z.iso.date("Choose a date."), time: z.string().regex(/^([01]\d|2[0-3]):[0-5]\d$/, "Choose a time."), guests: z.coerce.number().int().min(1).max(500), adminNote: z.string().trim().max(500).default("") }).parse(Object.fromEntries(form));
    await db.reservation.update({ where: { id: d.id }, data: { date: d.date, time: d.time, guests: d.guests, adminNote: d.adminNote } });
    await audit(user.id, "reservation.edit", d.id);
    return undefined;
  }, "Booking saved.");
}

// ---- reviews ----
export async function moderateReview(reviewId: string, to: "APPROVED" | "REJECTED" | "DELETE") {
  return run(async () => {
    const user = await requirePermission("reviews");
    const verdict = z.enum(["APPROVED", "REJECTED", "DELETE"]).parse(to);
    const review = await db.review.findUnique({ where: { id: id.parse(reviewId) } });
    if (!review) throw new UserError("Review not found.");
    if (verdict === "DELETE") {
      await db.review.delete({ where: { id: review.id } });
      const media = review.image && (await db.media.findUnique({ where: { url: review.image } }));
      if (media) { await deleteStored(media); await db.media.delete({ where: { id: media.id } }); }
    } else await db.review.update({ where: { id: review.id }, data: { status: verdict } });
    expire("reviews");
    await audit(user.id, `review.${verdict.toLowerCase()}`, review.id);
    return undefined;
  }, to === "APPROVED" ? "Review published." : to === "REJECTED" ? "Review rejected." : "Review deleted.");
}

// ---- menu ----
const choice = z.object({ name: z.string().trim().min(1, "Name every option.").max(60), priceDelta: z.number().int().min(-1_000_000).max(1_000_000), available: z.boolean(), isDefault: z.boolean() });
const group = z.object({ name: z.string().trim().min(1, "Name every option group.").max(60), kind: z.enum(["VARIATION", "OPTION", "ADDON"]), minSelect: z.number().int().min(0).max(20), maxSelect: z.number().int().min(1).max(20), choices: z.array(choice).min(1, "Each group needs at least one option.").max(30) })
  .refine((g) => g.minSelect <= g.maxSelect, "The minimum cannot be more than the maximum.")
  .refine((g) => g.choices.length >= g.minSelect, "A group needs at least as many options as its minimum.")
  .refine((g) => g.choices.filter((c) => c.isDefault).length <= g.maxSelect, "Too many options are preselected.");
const productSchema = z.object({
  id: id.optional(), categoryId: id, name: z.string().trim().min(1, "Enter a name.").max(80), slug: z.string().trim().max(60).default(""), tagline: z.string().trim().max(160), description: z.string().trim().max(3000),
  price: z.number({ error: "Enter a price." }).int().min(0).max(100_000_000), heatC: z.number().int().min(-50).max(1200).nullable(), cookTime: z.string().trim().max(40), fuel: z.string().trim().max(60),
  dietary: z.array(z.string().trim().min(1).max(30)).max(12), allergens: z.string().trim().max(200), available: z.boolean(), soldOut: z.boolean(), featured: z.boolean(),
  images: z.array(z.object({ url: z.string().max(400).regex(SAFE_IMAGE), alt: z.string().trim().max(200) })).max(12), optionGroups: z.array(group).max(12),
});
export type ProductInput = z.input<typeof productSchema>;

export async function saveProduct(input: ProductInput) {
  return run(async () => {
    const user = await requirePermission("menu");
    const { id: pid, images, optionGroups, slug, ...d } = productSchema.parse(input);
    const data = { ...d, slug: slugify(slug || d.name) || `dish-${Date.now()}` };
    const nested = {
      images: { create: images.map((im, position) => ({ ...im, position })) },
      optionGroups: { create: optionGroups.map(({ choices, ...g }, position) => ({ ...g, position, choices: { create: choices.map((c, position) => ({ ...c, position })) } })) },
    };
    try {
      const saved = await db.$transaction(async (tx) => {
        if (!pid) return tx.product.create({ data: { ...data, ...nested, position: await tx.product.count({ where: { categoryId: d.categoryId } }) } });
        await tx.productImage.deleteMany({ where: { productId: pid } });
        await tx.optionGroup.deleteMany({ where: { productId: pid } });
        return tx.product.update({ where: { id: pid }, data: { ...data, ...nested } });
      });
      expire("catalog");
      await audit(user.id, pid ? "product.edit" : "product.create", saved.name);
      return { id: saved.id };
    } catch (e) {
      if (unique(e)) throw new UserError("Another dish already uses that web address.", { slug: "Already used" });
      throw e;
    }
  }, "Dish saved.");
}
export async function deleteProduct(productId: string) {
  return run(async () => {
    const user = await requirePermission("menu");
    const p = await db.product.delete({ where: { id: id.parse(productId) } });
    expire("catalog");
    await audit(user.id, "product.delete", p.name);
    return undefined;
  }, "Dish deleted. Past orders keep their record of it.");
}
export async function toggleProduct(productId: string, field: "available" | "soldOut" | "featured", value: boolean) {
  return run(async () => {
    await requirePermission("menu");
    await db.product.update({ where: { id: id.parse(productId) }, data: { [z.enum(["available", "soldOut", "featured"]).parse(field)]: z.boolean().parse(value) } });
    expire("catalog");
    return undefined;
  });
}
export async function reorder(kind: "category" | "product", ids: string[]) {
  return run(async () => {
    await requirePermission("menu");
    const list = z.array(id).max(500).parse(ids);
    await db.$transaction(list.map((x, position) => (kind === "category" ? db.category.update({ where: { id: x }, data: { position } }) : db.product.update({ where: { id: x }, data: { position } }))));
    expire("catalog");
    return undefined;
  });
}
export async function saveCategory(input: { id?: string; name: string; slug: string; description: string; image: string; color: string; visible: boolean }) {
  return run(async () => {
    const user = await requirePermission("menu");
    const { id: cid, ...d } = z.object({ id: id.optional(), name: z.string().trim().min(1, "Enter a name.").max(60), slug: z.string().max(60), description: z.string().trim().max(300), image, color: z.string().regex(/^#[0-9a-fA-F]{6}$/), visible: z.boolean() }).parse(input);
    const data = { ...d, slug: slugify(d.slug || d.name) };
    if (!data.slug) throw new UserError("Enter a web address using letters or numbers.");
    try {
      const c = cid ? await db.category.update({ where: { id: cid }, data }) : await db.category.create({ data: { ...data, position: await db.category.count() } });
      expire("catalog");
      await audit(user.id, cid ? "category.edit" : "category.create", c.name);
      return { id: c.id };
    } catch (e) {
      if (unique(e)) throw new UserError("Another category already uses that web address.");
      throw e;
    }
  }, "Category saved.");
}
export async function deleteCategory(categoryId: string) {
  return run(async () => {
    const user = await requirePermission("menu");
    const c = await db.category.findUnique({ where: { id: id.parse(categoryId) }, include: { _count: { select: { products: true } } } });
    if (!c) throw new UserError("Category not found.");
    if (c._count.products) throw new UserError(`Move or delete the ${c._count.products} dishes in ${c.name} first.`);
    await db.category.delete({ where: { id: c.id } });
    expire("catalog");
    await audit(user.id, "category.delete", c.name);
    return undefined;
  }, "Category deleted.");
}

// ---- coupons ----
export async function saveCoupon(form: FormData) {
  return run(async () => {
    const user = await requirePermission("coupons");
    const d = z.object({ code: z.string().trim().toUpperCase().regex(/^[A-Z0-9-]{3,30}$/, "Codes use 3 to 30 letters, numbers or dashes."), kind: z.enum(["percent", "amount"]), value: z.coerce.number().positive("Enter how much it takes off."), minSubtotal: z.coerce.number().int().min(0).default(0), maxUses: z.coerce.number().int().min(0).default(0), expiresAt: z.union([z.literal(""), z.iso.date()]).default("") }).parse(Object.fromEntries(form));
    if (d.kind === "percent" && (d.value > 100 || !Number.isInteger(d.value))) throw new UserError("Use a whole percentage up to 100.");
    try {
      await db.coupon.create({ data: { code: d.code, percentOff: d.kind === "percent" ? d.value : null, amountOff: d.kind === "amount" ? Math.round(d.value) : null, minSubtotal: d.minSubtotal, maxUses: d.maxUses || null, expiresAt: d.expiresAt ? new Date(`${d.expiresAt}T23:59:59Z`) : null } });
    } catch (e) { if (unique(e)) throw new UserError("That code already exists."); throw e; }
    await audit(user.id, "coupon.create", d.code);
    return undefined;
  }, "Coupon created.");
}
export async function toggleCoupon(couponId: string, active: boolean) {
  return run(async () => { await requirePermission("coupons"); await db.coupon.update({ where: { id: id.parse(couponId) }, data: { active: z.boolean().parse(active) } }); return undefined; });
}
export async function deleteCoupon(couponId: string) {
  return run(async () => { const u = await requirePermission("coupons"); const c = await db.coupon.delete({ where: { id: id.parse(couponId) } }); await audit(u.id, "coupon.delete", c.code); return undefined; }, "Coupon deleted.");
}

// ---- people ----
export async function setRestricted(userId: string, restricted: boolean, noteText = "") {
  return run(async () => {
    const me = await requirePermission("customers");
    const target = await db.user.findUnique({ where: { id: id.parse(userId) } });
    if (!target || target.role !== "CUSTOMER") throw new UserError("Only customer accounts can be restricted.");
    await db.$transaction([
      db.user.update({ where: { id: target.id }, data: { restrictedAt: restricted ? new Date() : null, restrictNote: restricted ? noteText.slice(0, 300) : null } }),
      ...(restricted ? [db.session.deleteMany({ where: { userId: target.id } })] : []),
    ]);
    await audit(me.id, restricted ? "customer.restrict" : "customer.unrestrict", target.email);
    return undefined;
  }, restricted ? "Account restricted and logged out." : "Restriction lifted.");
}
/** For when email is not set up: staff hand the link to a customer they have identified. Owner only for staff accounts. */
export async function makeResetLink(userId: string) {
  return run(async () => {
    const me = await requirePermission("customers");
    const target = await db.user.findUnique({ where: { id: id.parse(userId) } });
    if (!target) throw new UserError("Account not found.");
    if (target.role !== "CUSTOMER") await requirePermission("team");
    const token = newToken();
    await db.passwordReset.create({ data: { tokenHash: sha256(token), userId: target.id, expiresAt: new Date(Date.now() + 36e5) } });
    await audit(me.id, "customer.reset-link", target.email);
    return { url: `${siteUrl()}/reset-password?token=${token}` };
  });
}
export async function setRole(form: FormData) {
  return run(async () => {
    const me = await requirePermission("team");
    const d = z.object({ email: z.email("Enter the email they signed up with.").transform((e) => e.toLowerCase()), role: z.enum(Role) }).parse(Object.fromEntries(form));
    await db.$transaction(async (tx) => {
      await tx.$executeRaw`SELECT pg_advisory_xact_lock(7001)`;
      const target = await tx.user.findUnique({ where: { email: d.email } });
      if (!target) throw new UserError("No account uses that email. Ask them to sign up first.");
      if (target.role === "OWNER" && d.role !== "OWNER" && (await tx.user.count({ where: { role: "OWNER" } })) <= 1) throw new UserError("There must be at least one owner.");
      await tx.user.update({ where: { id: target.id }, data: { role: d.role } });
      await tx.session.deleteMany({ where: { userId: target.id, ...(target.id === me.id && { id: "" }) } });
    });
    await audit(me.id, `team.${d.role.toLowerCase()}`, d.email);
    return undefined;
  }, "Access updated. They need to log in again.");
}

// ---- settings and inbox ----
export async function saveSettings(key: SettingsKey, value: unknown) {
  return run(async () => {
    const user = await requirePermission("settings");
    const k = z.enum(Object.keys(settingsSchema.shape) as [SettingsKey, ...SettingsKey[]]).parse(key);
    const data = settingsSchema.shape[k].parse(value) as Prisma.InputJsonValue;
    await db.setting.upsert({ where: { key: k }, create: { key: k, value: data }, update: { value: data } });
    expire("settings");
    await audit(user.id, "settings.save", k);
    return undefined;
  }, "Settings saved.");
}
export async function markMessage(messageId: string, read: boolean) {
  return run(async () => { await requirePermission("customers"); await db.contactMessage.update({ where: { id: id.parse(messageId) }, data: { readAt: read ? new Date() : null } }); return undefined; });
}
export async function deleteMessage(messageId: string) {
  return run(async () => { await requirePermission("customers"); await db.contactMessage.delete({ where: { id: id.parse(messageId) } }); return undefined; }, "Message deleted.");
}

// ---- media ----
async function mediaUsage(url: string) {
  const [images, categories, revisions, sections, settings, posts] = await Promise.all([
    db.productImage.findMany({ where: { url }, select: { product: { select: { name: true } } } }), db.category.findMany({ where: { image: url }, select: { name: true } }),
    db.$queryRaw<{ title: string }[]>`SELECT p.title FROM "Page" p JOIN "PageRevision" r ON r.id = p."publishedRevisionId" WHERE position(${url} in r.sections::text) > 0`,
    db.$queryRaw<{ title: string }[]>`SELECT DISTINCT p.title FROM "Page" p JOIN "PageSection" s ON s."pageId" = p.id WHERE position(${url} in s.content::text || s.styles::text) > 0`,
    db.$queryRaw<{ key: string }[]>`SELECT key FROM "Setting" WHERE position(${url} in value::text) > 0`,
    db.$queryRaw<{ title: string }[]>`SELECT title FROM "Post" WHERE cover = ${url} OR position(${url} in blocks::text) > 0`,
  ]);
  return [...new Set([...images.map((i) => `Dish: ${i.product.name}`), ...categories.map((c) => `Category: ${c.name}`), ...revisions.map((r) => `Page: ${r.title}`), ...sections.map((r) => `Page: ${r.title}`), ...settings.map(() => "Settings"), ...posts.map((p) => `Article: ${p.title}`)])];
}
export async function getMediaUsage(mediaId: string) {
  return run(async () => { await requirePermission("media"); const m = await db.media.findUnique({ where: { id: id.parse(mediaId) } }); return m ? mediaUsage(m.url) : []; });
}
export async function saveMedia(mediaId: string, input: { name: string; alt: string; folder: string }) {
  return run(async () => {
    await requirePermission("media");
    const d = z.object({ name: z.string().trim().min(1, "Enter a name.").max(120), alt: z.string().trim().max(200), folder: z.string().trim().min(1).max(40) }).parse(input);
    await db.media.update({ where: { id: id.parse(mediaId) }, data: d });
    return undefined;
  }, "Image details saved.");
}
export async function deleteMedia(mediaId: string) {
  return run(async () => {
    const user = await requirePermission("media");
    const m = await db.media.findUnique({ where: { id: id.parse(mediaId) } });
    if (!m) throw new UserError("Image not found.");
    const used = await mediaUsage(m.url);
    if (used.length) throw new UserError(`Still in use by ${used.join(", ")}. Replace it there first.`);
    await deleteStored(m);
    await db.media.delete({ where: { id: m.id } });
    await audit(user.id, "media.delete", m.name);
    return undefined;
  }, "Image deleted.");
}
/** Uploads a new file and points everything that used the old image at it. */
export async function replaceMedia(form: FormData) {
  return run(async () => {
    const user = await requirePermission("media");
    const old = await db.media.findUnique({ where: { id: id.parse(form.get("id")) } });
    const file = form.get("file");
    if (!old || !(file instanceof File) || !file.size) throw new UserError("Choose a replacement image.");
    const next = await storeImage(file, { name: old.name, folder: old.folder, alt: old.alt, userId: user.id });
    const a = JSON.stringify(old.url).slice(1, -1), b = JSON.stringify(next.url).slice(1, -1);
    await db.$transaction([
      db.productImage.updateMany({ where: { url: old.url }, data: { url: next.url } }), db.category.updateMany({ where: { image: old.url }, data: { image: next.url } }),
      db.$executeRaw`UPDATE "PageSection" SET content = replace(content::text, ${a}, ${b})::jsonb, styles = replace(styles::text, ${a}, ${b})::jsonb WHERE position(${a} in content::text || styles::text) > 0`,
      db.$executeRaw`UPDATE "PageRevision" SET sections = replace(sections::text, ${a}, ${b})::jsonb WHERE position(${a} in sections::text) > 0`,
      db.$executeRaw`UPDATE "Setting" SET value = replace(value::text, ${a}, ${b})::jsonb WHERE position(${a} in value::text) > 0`,
      db.post.updateMany({ where: { cover: old.url }, data: { cover: next.url } }),
      db.$executeRaw`UPDATE "Post" SET blocks = replace(blocks::text, ${a}, ${b})::jsonb WHERE position(${a} in blocks::text) > 0`,
    ]);
    if (old.storage !== "static") await deleteStored(old);
    await db.media.delete({ where: { id: old.id } });
    expire("catalog", "settings", "blog", ...(await db.page.findMany({ select: { slug: true } })).map((p) => `page:${p.slug}`));
    await audit(user.id, "media.replace", old.name);
    return { id: next.id };
  }, "Image replaced everywhere it was used.");
}
