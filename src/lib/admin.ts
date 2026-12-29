import "server-only";
import { db } from "./db";

export const audit = (userId: string, action: string, target = "") => db.auditLog.create({ data: { userId, action, target } });

export const slugify = (s: string) => s.normalize("NFKD").replace(/[\u0300-\u036f]/g, "").toLowerCase().replace(/[^a-z0-9]+/g, "-").replace(/^-|-$/g, "").slice(0, 60);
