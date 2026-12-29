import type { Role } from "@/generated/prisma/enums";

export type Permission = "orders" | "reservations" | "reviews" | "menu" | "content" | "media" | "customers" | "coupons" | "settings" | "team";

const STAFF: Permission[] = ["orders", "reservations", "reviews"];
const MANAGER: Permission[] = [...STAFF, "menu", "content", "media", "customers", "coupons"];
const GRANTS: Record<Role, Permission[]> = { CUSTOMER: [], STAFF, MANAGER, OWNER: [...MANAGER, "settings", "team"] };

export const can = (role: Role, permission: Permission) => GRANTS[role].includes(permission);
export const isStaff = (role: Role) => role !== "CUSTOMER";
