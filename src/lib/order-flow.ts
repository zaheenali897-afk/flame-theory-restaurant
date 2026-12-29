import type { Fulfilment, OrderStatus, ReservationStatus } from "@/generated/prisma/enums";

export const STATUS_LABEL: Record<OrderStatus, string> = { PENDING: "Pending", CONFIRMED: "Confirmed", PREPARING: "Preparing", READY: "Ready", OUT_FOR_DELIVERY: "Out for delivery", COMPLETED: "Completed", CANCELLED: "Cancelled" };
export const RES_LABEL: Record<ReservationStatus, string> = { PENDING: "Pending", CONFIRMED: "Confirmed", SEATED: "Seated", COMPLETED: "Completed", REJECTED: "Declined", CANCELLED: "Cancelled", NO_SHOW: "No-show" };

export const stepsFor = (f: Fulfilment): OrderStatus[] => ["PENDING", "CONFIRMED", "PREPARING", "READY", ...(f === "DELIVERY" ? (["OUT_FOR_DELIVERY"] as const) : []), "COMPLETED"];

/** Orders move forward (skipping is allowed) or are cancelled. Finished orders do not reopen. */
export function nextStatuses(status: OrderStatus, f: Fulfilment): OrderStatus[] {
  if (status === "COMPLETED" || status === "CANCELLED") return [];
  const steps = stepsFor(f);
  return [...steps.slice(steps.indexOf(status) + 1), "CANCELLED"];
}

const RES_NEXT: Record<ReservationStatus, ReservationStatus[]> = {
  PENDING: ["CONFIRMED", "REJECTED"], CONFIRMED: ["SEATED", "NO_SHOW", "CANCELLED"], SEATED: ["COMPLETED"], REJECTED: ["CONFIRMED"], CANCELLED: ["CONFIRMED"], NO_SHOW: ["SEATED"], COMPLETED: [],
};
export const nextReservation = (s: ReservationStatus) => RES_NEXT[s];
