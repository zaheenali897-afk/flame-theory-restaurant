"use server";
import { z } from "zod";
import { db } from "@/lib/db";
import { run, UserError } from "@/lib/action";
import { clientIp, getUser } from "@/lib/auth";
import { rateLimit } from "@/lib/rate-limit";
import { expire, readSettings } from "@/lib/settings";
import { slotsFor } from "@/lib/schedule";
import { storeImage } from "@/lib/storage";
import { deleteStored } from "@/lib/storage";

const HOLDS = ["PENDING", "CONFIRMED", "SEATED"] as const;
const isoDate = z.iso.date("Choose a date.");

export async function getSlots(date: string, guests: number) {
  return run(async () => {
    const d = z.object({ date: isoDate, guests: z.number().int().min(1).max(100) }).parse({ date, guests });
    await rateLimit("slots", await clientIp(), 200, 600);
    const s = await readSettings();
    const taken = await db.reservation.groupBy({ by: ["time"], where: { date: d.date, status: { in: [...HOLDS] } }, _sum: { guests: true } });
    const used = new Map(taken.map((t) => [t.time, t._sum.guests ?? 0]));
    return slotsFor(d.date, s).map((time) => ({ time, free: (used.get(time) ?? 0) + d.guests <= s.reservations.guestsPerSlot }));
  });
}

export async function reserve(form: FormData) {
  return run(async () => {
    const s = await readSettings();
    const d = z.object({
      name: z.string().trim().min(1, "Enter your name.").max(80), email: z.email("Enter a valid email address.").max(200).transform((e) => e.toLowerCase()), phone: z.string().trim().regex(/^[+\d][\d\s()-]{5,24}$/, "Enter a phone number we can reach you on."),
      date: isoDate, time: z.string().regex(/^\d\d:\d\d$/, "Choose a time."), guests: z.coerce.number().int().min(1, "Choose how many guests.").max(s.reservations.maxParty, `Online booking takes up to ${s.reservations.maxParty} guests. Call us for a larger party.`), requests: z.string().trim().max(500).default(""),
    }).parse(Object.fromEntries(form));
    await rateLimit("reserve", await clientIp(), 10, 3600);
    if (!s.reservations.enabled) throw new UserError("Online booking is closed right now. Call us instead.");
    if (!slotsFor(d.date, s).includes(d.time)) throw new UserError("We are not taking bookings for that time. Choose another.", { time: "Not available" });
    const user = await getUser();
    await db.$transaction(async (tx) => {
      // One lock per slot, so two parties cannot both take the last seats.
      await tx.$executeRaw`SELECT pg_advisory_xact_lock(hashtext(${`${d.date} ${d.time}`}))`;
      const used = await tx.reservation.aggregate({ where: { date: d.date, time: d.time, status: { in: [...HOLDS] } }, _sum: { guests: true } });
      if ((used._sum.guests ?? 0) + d.guests > s.reservations.guestsPerSlot) throw new UserError("That time has just filled up. Choose another.", { time: "Full" });
      await tx.reservation.create({ data: { ...d, userId: user?.id } });
    });
    return { date: d.date, time: d.time, guests: d.guests };
  });
}

export async function cancelMyReservation(reservationId: string) {
  return run(async () => {
    const user = await getUser();
    if (!user) throw new UserError("Log in to manage your bookings.");
    const r = await db.reservation.updateMany({ where: { id: z.string().max(40).parse(reservationId), userId: user.id, status: { in: ["PENDING", "CONFIRMED"] } }, data: { status: "CANCELLED" } });
    if (!r.count) throw new UserError("That booking cannot be cancelled here.");
    return undefined;
  }, "Booking cancelled.");
}

const reviewSchema = z.object({ rating: z.coerce.number({ error: "Choose a rating." }).int().min(1, "Choose a rating.").max(5), body: z.string().trim().min(10, "Write at least a sentence.").max(1500), productId: z.string().max(40).default("") });

export async function submitReview(form: FormData) {
  return run(async () => {
    const user = await getUser();
    if (!user) throw new UserError("Log in to leave a review.");
    const d = reviewSchema.parse({ rating: form.get("rating") ?? undefined, body: form.get("body"), productId: form.get("productId") ?? "" });
    await rateLimit("review", user.id, 6, 86400);
    const productId = d.productId || null;
    if (productId && !(await db.product.findUnique({ where: { id: productId }, select: { id: true } }))) throw new UserError("That dish is no longer on the menu.");
    if (await db.review.findFirst({ where: { userId: user.id, productId }, select: { id: true } })) throw new UserError("You already reviewed this. Edit it from your account.");
    const bought = await db.order.findFirst({ where: { userId: user.id, status: "COMPLETED", ...(productId && { items: { some: { productId } } }) }, select: { id: true } });
    const file = form.get("image");
    const image = file instanceof File && file.size ? (await storeImage(file, { folder: "Reviews", name: "Review photo", userId: user.id })).url : "";
    await db.review.create({ data: { userId: user.id, productId, rating: d.rating, body: d.body, image, displayName: user.profile?.name.split(/\s+/)[0] || "Guest", verified: Boolean(bought) } });
    return undefined;
  }, "Thank you. Your review will appear once we have checked it.");
}

/** Editing sends a review back to moderation, so approved text cannot be swapped for something else. */
export async function editMyReview(form: FormData) {
  return run(async () => {
    const user = await getUser();
    if (!user) throw new UserError("Log in to edit your review.");
    const d = reviewSchema.parse({ rating: form.get("rating") ?? undefined, body: form.get("body") });
    const r = await db.review.updateMany({ where: { id: z.string().max(40).parse(form.get("id")), userId: user.id }, data: { rating: d.rating, body: d.body, status: "PENDING" } });
    if (!r.count) throw new UserError("That review was not found.");
    expire("reviews");
    return undefined;
  }, "Saved. It will reappear once we have checked it.");
}

export async function deleteMyReview(reviewId: string) {
  return run(async () => {
    const user = await getUser();
    if (!user) throw new UserError("Log in to delete your review.");
    const review = await db.review.findFirst({ where: { id: z.string().max(40).parse(reviewId), userId: user.id } });
    if (!review) throw new UserError("That review was not found.");
    await db.review.delete({ where: { id: review.id } });
    const media = review.image && (await db.media.findUnique({ where: { url: review.image } }));
    if (media) { await deleteStored(media); await db.media.delete({ where: { id: media.id } }); }
    expire("reviews");
    return undefined;
  }, "Review deleted.");
}

export async function subscribe(form: FormData) {
  return run(async () => {
    const email = z.email("Enter a valid email address.").max(200).parse(form.get("email")).toLowerCase();
    await rateLimit("subscribe", await clientIp(), 10, 3600);
    await db.subscriber.upsert({ where: { email }, create: { email }, update: {} });
    return undefined;
  }, "You are on the list.");
}

export async function sendMessage(form: FormData) {
  return run(async () => {
    const d = z.object({ name: z.string().trim().min(1, "Enter your name.").max(80), email: z.email("Enter a valid email address.").max(200), subject: z.string().trim().max(120).default(""), body: z.string().trim().min(5, "Write your message.").max(3000) }).parse(Object.fromEntries(form));
    await rateLimit("contact", await clientIp(), 6, 3600);
    await db.contactMessage.create({ data: d });
    return undefined;
  }, "Message sent. We read every one.");
}
