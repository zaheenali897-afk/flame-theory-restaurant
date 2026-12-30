import { z } from "zod";

const color = z.string().regex(/^#[0-9a-fA-F]{6}$/, "Use a colour like #c65b32.");
const hhmm = z.string().regex(/^([01]\d|2[0-3]):[0-5]\d$/, "Use a time like 17:30.");
const link = z.union([z.literal(""), z.url({ protocol: /^https$/, error: "Use a full https:// link." })]);
const text = (max = 200) => z.string().trim().max(max);

export const DAYS = ["Sunday", "Monday", "Tuesday", "Wednesday", "Thursday", "Friday", "Saturday"] as const;
export const day = z.object({ closed: z.boolean(), open: hhmm, close: hhmm });
export type Day = z.infer<typeof day>;

export const settingsSchema = z.object({
  brand: z.object({
    name: text(60).min(1, "Enter the restaurant name."),
    tagline: text(160),
    logo: text(500),
    theme: z.object({ obsidian: color, charcoal: color, burnt: color, ember: color, ivory: color }),
  }),
  contact: z.object({ email: z.union([z.literal(""), z.email("Enter a valid email.")]), phone: text(40), address: text(200), city: text(80), mapUrl: link, instagram: link, facebook: link, tiktok: link, x: link }),
  hours: z.object({
    timezone: text(60).refine((tz) => { try { new Intl.DateTimeFormat("en", { timeZone: tz }); return true; } catch { return false; } }, "Use a timezone like Asia/Karachi or Europe/London."),
    days: z.array(day).length(7),
    closedDates: z.array(z.iso.date()).max(100),
  }),
  ordering: z.object({
    acceptingOrders: z.boolean(), delivery: z.boolean(), pickup: z.boolean(),
    currency: z.string().regex(/^[A-Z]{3}$/, "Use a 3-letter currency code.").refine((c) => { try { new Intl.NumberFormat("en", { style: "currency", currency: c }); return true; } catch { return false; } }, "Unknown currency."),
    deliveryFee: z.number().int().min(0), freeDeliveryOver: z.number().int().min(0), minimumOrder: z.number().int().min(0),
    deliveryArea: text(200), deliveryEstimate: text(60), pickupEstimate: text(60),
    taxPercent: z.number().min(0).max(100), taxIncluded: z.boolean(), taxLabel: text(30),
    cashOnDelivery: z.boolean(), payAtCounter: z.boolean(),
  }),
  reservations: z.object({
    enabled: z.boolean(), slotMinutes: z.number().int().min(15).max(180), guestsPerSlot: z.number().int().min(1).max(1000), maxParty: z.number().int().min(1).max(100),
    leadHours: z.number().min(0).max(168), daysAhead: z.number().int().min(1).max(365), lastSeatingMinutes: z.number().int().min(0).max(300),
  }),
  navigation: z.object({ links: z.array(z.object({ label: text(40).min(1), href: text(200).regex(/^(\/|https:\/\/)/, "Links start with / or https://") })).max(8), footerNote: text(300) }),
});

export type Settings = z.infer<typeof settingsSchema>;
export type SettingsKey = keyof Settings;

const weekday: Day = { closed: false, open: "12:00", close: "23:00" };
export const DEFAULT_SETTINGS: Settings = {
  brand: { name: "Flame Theory", tagline: "Fire is an ingredient. We measure it.", logo: "", theme: { obsidian: "#171715", charcoal: "#29231f", burnt: "#c65b32", ember: "#e8a06a", ivory: "#f1e8d8" } },
  contact: { email: "", phone: "", address: "", city: "", mapUrl: "", instagram: "", facebook: "", tiktok: "", x: "" },
  hours: { timezone: "UTC", days: [weekday, { ...weekday, closed: true }, weekday, weekday, weekday, { ...weekday, close: "23:59" }, { ...weekday, close: "23:59" }], closedDates: [] },
  ordering: { acceptingOrders: true, delivery: true, pickup: true, currency: "USD", deliveryFee: 399, freeDeliveryOver: 5000, minimumOrder: 1000, deliveryArea: "", deliveryEstimate: "35 to 50 minutes", pickupEstimate: "20 minutes", taxPercent: 0, taxIncluded: true, taxLabel: "Tax", cashOnDelivery: true, payAtCounter: true },
  reservations: { enabled: true, slotMinutes: 30, guestsPerSlot: 24, maxParty: 10, leadHours: 2, daysAhead: 60, lastSeatingMinutes: 90 },
  navigation: { links: [{ label: "Menu", href: "/menu" }, { label: "Story", href: "/story" }, { label: "Blog", href: "/blog" }, { label: "Reserve", href: "/reservations" }, { label: "Reviews", href: "/reviews" }, { label: "Contact", href: "/contact" }], footerNote: "Cooked over live fire, one temperature at a time." },
};
