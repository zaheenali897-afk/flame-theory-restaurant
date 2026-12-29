import { describe, expect, it } from "vitest";
import { formatMoney, toMajor, toMinor } from "@/lib/money";
import { nextReservation, nextStatuses, stepsFor } from "@/lib/order-flow";
import { can } from "@/lib/permissions";
import { couponDiscount, orderTotals, priceLine, type PricedProduct } from "@/lib/pricing";
import { isOpenNow, localNow, slotsFor } from "@/lib/schedule";
import { DEFAULT_SETTINGS } from "@/lib/settings-schema";

const dish: PricedProduct = { price: 1000, available: true, soldOut: false, optionGroups: [
  { id: "size", name: "Size", minSelect: 1, maxSelect: 1, choices: [{ id: "s", name: "Small", priceDelta: 0, available: true }, { id: "l", name: "Large", priceDelta: 350, available: true }] },
  { id: "add", name: "Extras", minSelect: 0, maxSelect: 2, choices: [{ id: "a", name: "A", priceDelta: 100, available: true }, { id: "b", name: "B", priceDelta: 200, available: true }, { id: "c", name: "C", priceDelta: 50, available: false }, { id: "d", name: "D", priceDelta: 50, available: true }] },
] };

describe("line price", () => {
  it("adds option prices", () => expect(priceLine(dish, ["l", "a", "b"])).toMatchObject({ ok: true, unitPrice: 1650 }));
  it.each([[[], "Choose an option"], [["s", "l"], "up to 1"], [["s", "a", "b", "d"], "up to 2"], [["s", "c"], "not available"], [["s", "zzz"], "no longer offered"], [["s", "s"], "twice"]])("refuses %j", (ids, why) => expect(priceLine(dish, ids as string[])).toMatchObject({ ok: false, error: expect.stringContaining(why as string) }));
  it("refuses sold out and hidden dishes", () => { expect(priceLine({ ...dish, soldOut: true }, ["s"]).ok).toBe(false); expect(priceLine({ ...dish, available: false }, ["s"]).ok).toBe(false); });
});

describe("coupons and totals", () => {
  const c = { code: "X", percentOff: 10, amountOff: null, minSubtotal: 1000, maxUses: 2, uses: 0, expiresAt: null, active: true };
  it("applies a percentage", () => expect(couponDiscount(c, 1995)).toBe(200));
  it("never exceeds the order", () => expect(couponDiscount({ ...c, percentOff: null, amountOff: 9000 }, 2000)).toBe(2000));
  it("refuses expired, used up, inactive and small orders", () => { for (const [x, n] of [[{ ...c, expiresAt: new Date(0) }, 2000], [{ ...c, uses: 2 }, 2000], [{ ...c, active: false }, 2000], [c, 999]] as const) expect(couponDiscount(x, n)).toBeNull(); });
  const rules = { deliveryFee: 300, freeDeliveryOver: 5000, taxPercent: 10, taxIncluded: false };
  it("adds tax and delivery", () => expect(orderTotals(2000, 500, true, rules)).toMatchObject({ tax: 150, deliveryFee: 300, total: 1950 }));
  it("waives delivery and skips it for pickup", () => { expect(orderTotals(5000, 0, true, rules).deliveryFee).toBe(0); expect(orderTotals(2000, 0, false, rules).deliveryFee).toBe(0); });
  it("does not add included tax twice", () => expect(orderTotals(1100, 0, false, { ...rules, taxIncluded: true })).toMatchObject({ tax: 100, total: 1100 }));
  it("handles currencies with no decimals", () => { expect(toMinor(1500, "JPY")).toBe(1500); expect(toMajor(1599, "USD")).toBe(15.99); expect(formatMoney(1500, "USD")).toBe("$15.00"); });
});

describe("time", () => {
  const day = (open: string, close: string, closed = false) => Array.from({ length: 7 }, () => ({ open, close, closed }));
  const s = (days: ReturnType<typeof day>, timezone = "UTC") => ({ hours: { ...DEFAULT_SETTINGS.hours, timezone, days, closedDates: ["2027-01-03"] }, reservations: { ...DEFAULT_SETTINGS.reservations, enabled: true, slotMinutes: 30, leadHours: 2, daysAhead: 30, lastSeatingMinutes: 60 } });
  const now = new Date("2027-01-01T12:10:00Z");
  it("respects notice, last seating and closed days", () => {
    const x = s(day("12:00", "22:00"));
    expect(slotsFor("2027-01-01", x, now)[0]).toBe("14:30"); expect(slotsFor("2027-01-02", x, now).at(-1)).toBe("21:00");
    expect(slotsFor("2027-01-03", x, now)).toEqual([]); expect(slotsFor("2026-12-31", x, now)).toEqual([]); expect(slotsFor("2027-03-01", x, now)).toEqual([]); expect(slotsFor("nonsense", x, now)).toEqual([]);
  });
  it("uses the restaurant's timezone", () => expect(localNow("Asia/Karachi", new Date("2027-01-01T20:00:00Z"))).toEqual({ date: "2027-01-02", minutes: 60 }));
  it("stays open past midnight", () => { const x = s(day("18:00", "02:00")); expect(isOpenNow(x, new Date("2027-01-02T01:00:00Z"))).toBe(true); expect(isOpenNow(x, new Date("2027-01-02T03:00:00Z"))).toBe(false); });
});

describe("workflow and roles", () => {
  it("never reopens finished orders", () => { expect(nextStatuses("COMPLETED", "DELIVERY")).toEqual([]); expect(nextStatuses("CANCELLED", "PICKUP")).toEqual([]); });
  it("moves forward only", () => expect(nextStatuses("READY", "DELIVERY")).toEqual(["OUT_FOR_DELIVERY", "COMPLETED", "CANCELLED"]));
  it("has no delivery step for pickup", () => expect(stepsFor("PICKUP")).not.toContain("OUT_FOR_DELIVERY"));
  it("only seats confirmed guests", () => expect(nextReservation("PENDING")).toEqual(["CONFIRMED", "REJECTED"]));
  it("limits each role", () => { expect(can("CUSTOMER", "orders")).toBe(false); expect(can("STAFF", "orders")).toBe(true); expect(can("STAFF", "content")).toBe(false); expect(can("MANAGER", "settings")).toBe(false); expect(can("OWNER", "team")).toBe(true); });
});
