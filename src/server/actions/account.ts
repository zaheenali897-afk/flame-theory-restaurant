"use server";
import { z } from "zod";
import { db } from "@/lib/db";
import { run, UserError } from "@/lib/action";
import { clientIp, endSession, getUser, startSession } from "@/lib/auth";
import { hashPassword, newToken, safeEqual, sha256, verifyPassword } from "@/lib/crypto";
import { rateLimit } from "@/lib/rate-limit";
import { adoptGuestCart } from "@/lib/cart";
import { emailConfigured, sendEmail, siteUrl } from "@/lib/email";
import { getSettings } from "@/lib/settings";
import { isStaff } from "@/lib/permissions";

const email = z.email("Enter a valid email address.").max(200).transform((e) => e.toLowerCase());
const password = z.string().min(10, "Use at least 10 characters.").max(200);
const name = z.string().trim().min(1, "Enter your name.").max(80);
// Verifying against this keeps response time the same whether or not the account exists.
const DECOY = "scrypt$AAAAAAAAAAAAAAAAAAAAAA$" + "A".repeat(86);

const safeNext = (next: unknown, fallback: string) => (typeof next === "string" && /^\/(?![/\\])/.test(next) ? next : fallback);

export async function signup(form: FormData) {
  return run(async () => {
    const d = z.object({ name, email, password }).parse(Object.fromEntries(form));
    await rateLimit("signup", await clientIp(), 8, 3600);
    if (await db.user.findUnique({ where: { email: d.email }, select: { id: true } })) throw new UserError("That email already has an account. Log in instead.", { email: "Already registered" });
    const user = await db.user.create({ data: { email: d.email, passwordHash: await hashPassword(d.password), profile: { create: { name: d.name } }, cart: { create: {} } } });
    await startSession(user.id);
    await adoptGuestCart(user.id);
    return { next: safeNext(form.get("next"), "/account") };
  });
}

export async function login(form: FormData) {
  return run(async () => {
    const d = z.object({ email, password: z.string().min(1, "Enter your password.").max(200) }).parse(Object.fromEntries(form));
    await rateLimit("login-ip", await clientIp(), 30, 900);
    await rateLimit("login", d.email, 8, 900);
    const user = await db.user.findUnique({ where: { email: d.email } });
    const good = await verifyPassword(d.password, user?.passwordHash ?? DECOY);
    if (!user || !good) throw new UserError("That email and password do not match.");
    if (user.restrictedAt) throw new UserError("This account is restricted. Contact the restaurant.");
    await startSession(user.id);
    await adoptGuestCart(user.id);
    return { next: safeNext(form.get("next"), isStaff(user.role) ? "/admin" : "/account") };
  });
}

export async function logout() {
  await endSession();
}

export async function requestReset(form: FormData) {
  return run(async () => {
    const d = z.object({ email }).parse(Object.fromEntries(form));
    await rateLimit("reset-ip", await clientIp(), 10, 3600);
    await rateLimit("reset", d.email, 4, 3600);
    if (!emailConfigured()) return { sent: false };
    const user = await db.user.findUnique({ where: { email: d.email }, select: { id: true } });
    if (user) {
      const token = newToken();
      await db.passwordReset.create({ data: { tokenHash: sha256(token), userId: user.id, expiresAt: new Date(Date.now() + 36e5) } });
      const { brand } = await getSettings();
      await sendEmail(d.email, `Reset your ${brand.name} password`, `Use this link within one hour to choose a new password:\n\n${siteUrl()}/reset-password?token=${token}\n\nIf you did not ask for this, ignore this email.`);
    }
    return { sent: true };
  });
}

export async function resetPassword(form: FormData) {
  return run(async () => {
    const d = z.object({ token: z.string().min(20).max(100), password }).parse(Object.fromEntries(form));
    await rateLimit("reset-use", await clientIp(), 10, 3600);
    const passwordHash = await hashPassword(d.password);
    await db.$transaction(async (tx) => {
      // The conditional update makes the link single-use even if it is submitted twice at once.
      const used = await tx.passwordReset.updateMany({ where: { tokenHash: sha256(d.token), usedAt: null, expiresAt: { gt: new Date() } }, data: { usedAt: new Date() } });
      if (!used.count) throw new UserError("That link has expired or was already used. Request a new one.");
      const { userId } = await tx.passwordReset.findUniqueOrThrow({ where: { tokenHash: sha256(d.token) } });
      await tx.user.update({ where: { id: userId }, data: { passwordHash } });
      await tx.session.deleteMany({ where: { userId } });
    });
    return undefined;
  });
}

export async function updateProfile(form: FormData) {
  return run(async () => {
    const user = await getUser();
    if (!user) throw new UserError("Log in to update your details.");
    const short = z.string().trim().max(120).default("");
    const d = z.object({ name, phone: short, address: z.string().trim().max(200).default(""), city: short, postcode: short }).parse(Object.fromEntries(form));
    await db.customerProfile.upsert({ where: { userId: user.id }, create: { userId: user.id, ...d }, update: d });
    return undefined;
  }, "Details saved.");
}

export async function changePassword(form: FormData) {
  return run(async () => {
    const user = await getUser();
    if (!user) throw new UserError("Log in to change your password.");
    const d = z.object({ current: z.string().min(1, "Enter your current password.").max(200), password }).parse(Object.fromEntries(form));
    await rateLimit("change-password", user.id, 8, 900);
    const row = await db.user.findUniqueOrThrow({ where: { id: user.id }, select: { passwordHash: true } });
    if (!(await verifyPassword(d.current, row.passwordHash))) throw new UserError("Your current password is not right.", { current: "Not right" });
    await db.$transaction([db.user.update({ where: { id: user.id }, data: { passwordHash: await hashPassword(d.password) } }), db.session.deleteMany({ where: { userId: user.id } })]);
    await startSession(user.id);
    return undefined;
  }, "Password changed. Other devices were logged out.");
}

/** First-run only: creates the owner. Needs SETUP_TOKEN and refuses once an owner exists. */
export async function createOwner(form: FormData) {
  return run(async () => {
    const d = z.object({ token: z.string().max(200), name, email, password }).parse(Object.fromEntries(form));
    await rateLimit("setup", await clientIp(), 10, 3600);
    const expected = process.env.SETUP_TOKEN;
    if (!expected || !safeEqual(d.token, expected)) throw new UserError("That setup code is not right.", { token: "Not right" });
    const passwordHash = await hashPassword(d.password);
    const user = await db.$transaction(async (tx) => {
      await tx.$executeRaw`SELECT pg_advisory_xact_lock(7001)`;
      if (await tx.user.count({ where: { role: "OWNER" } })) throw new UserError("An owner already exists. Log in instead.");
      // Someone who already signed up as a customer becomes the owner, once they prove the account is theirs.
      const old = await tx.user.findUnique({ where: { email: d.email }, select: { id: true, passwordHash: true } });
      if (!old) return tx.user.create({ data: { email: d.email, passwordHash, role: "OWNER", profile: { create: { name: d.name } } } });
      if (!(await verifyPassword(d.password, old.passwordHash))) throw new UserError("That email already has an account here. Enter the password you use for it, or choose another email.", { password: "Not this account's password" });
      await tx.session.deleteMany({ where: { userId: old.id } });
      return tx.user.update({ where: { id: old.id }, data: { role: "OWNER" } });
    });
    await startSession(user.id);
    return { next: "/admin" };
  });
}
