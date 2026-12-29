import "server-only";
import { cache } from "react";
import { cookies, headers } from "next/headers";
import { redirect } from "next/navigation";
import { db } from "./db";
import { newToken, sha256 } from "./crypto";
import { can, isStaff, type Permission } from "./permissions";

const COOKIE = process.env.NODE_ENV === "production" ? "__Host-ft_session" : "ft_session";
const DAYS = 30;
// Browsers accept the __Host- prefix only over HTTPS, which local production runs do not have.
const secure = process.env.NODE_ENV === "production" && !process.env.INSECURE_COOKIES;
const cookieName = secure ? COOKIE : "ft_session";

export type SessionUser = NonNullable<Awaited<ReturnType<typeof getUser>>>;

export const getUser = cache(async () => {
  const token = (await cookies()).get(cookieName)?.value;
  if (!token) return null;
  const session = await db.session.findUnique({
    where: { id: sha256(token) },
    include: { user: { select: { id: true, email: true, role: true, restrictedAt: true, profile: true } } },
  });
  if (!session || session.expiresAt < new Date() || session.user.restrictedAt) return null;
  return session.user;
});

export async function startSession(userId: string) {
  const token = newToken();
  const expiresAt = new Date(Date.now() + DAYS * 864e5);
  await db.session.create({ data: { id: sha256(token), userId, expiresAt } });
  await db.session.deleteMany({ where: { expiresAt: { lt: new Date() } } });
  (await cookies()).set(cookieName, token, { httpOnly: true, secure, sameSite: "lax", path: "/", expires: expiresAt });
}

export async function endSession() {
  const jar = await cookies();
  const token = jar.get(cookieName)?.value;
  if (token) await db.session.deleteMany({ where: { id: sha256(token) } });
  jar.set(cookieName, "", { httpOnly: true, secure, sameSite: "lax", path: "/", maxAge: 0 });
}

/** For customer pages: sends visitors to log in, then back. */
export async function requireUser(next = "/account") {
  const user = await getUser();
  if (!user) redirect(`/login?next=${encodeURIComponent(next)}`);
  return user;
}

/** For admin pages. Customers get the public 404-like redirect, never a hint of what exists. */
export async function requireStaffPage(permission?: Permission) {
  const user = await getUser();
  if (!user) redirect("/login?next=/admin");
  if (!isStaff(user.role)) redirect("/account");
  if (permission && !can(user.role, permission)) redirect("/admin?denied=1");
  return user;
}

export class Forbidden extends Error {
  constructor() {
    super("You do not have access to do that.");
  }
}

/** For every admin mutation and API route: throws unless the caller holds the permission. */
export async function requirePermission(permission: Permission) {
  const user = await getUser();
  if (!user || !can(user.role, permission)) throw new Forbidden();
  return user;
}

export async function clientIp() {
  const h = await headers();
  return h.get("x-real-ip") ?? h.get("x-forwarded-for")?.split(",")[0]?.trim() ?? "local";
}

/** Route handlers have no built-in origin check (server actions do). */
export async function assertSameOrigin() {
  const h = await headers();
  const origin = h.get("origin");
  const host = h.get("x-forwarded-host") ?? h.get("host");
  if (!origin || new URL(origin).host !== host) throw new Forbidden();
}
