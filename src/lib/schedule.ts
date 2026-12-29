/** Restaurant-local time without a date library. Dates are "YYYY-MM-DD", times "HH:MM". */
import type { Settings } from "./settings-schema";

export function localNow(timezone: string, at = new Date()) {
  const p = Object.fromEntries(new Intl.DateTimeFormat("en-CA", { timeZone: timezone, year: "numeric", month: "2-digit", day: "2-digit", hour: "2-digit", minute: "2-digit", hourCycle: "h23" }).formatToParts(at).map((x) => [x.type, x.value]));
  return { date: `${p.year}-${p.month}-${p.day}`, minutes: Number(p.hour) * 60 + Number(p.minute) };
}
export const toMinutes = (t: string) => Number(t.slice(0, 2)) * 60 + Number(t.slice(3));
export const toTime = (m: number) => `${String(Math.floor(m / 60)).padStart(2, "0")}:${String(m % 60).padStart(2, "0")}`;
export const addDays = (date: string, n: number) => new Date(Date.parse(`${date}T00:00:00Z`) + n * 864e5).toISOString().slice(0, 10);
export const weekday = (date: string) => new Date(`${date}T00:00:00Z`).getUTCDay();
export const daysBetween = (a: string, b: string) => Math.round((Date.parse(`${b}T00:00:00Z`) - Date.parse(`${a}T00:00:00Z`)) / 864e5);
export const prettyDate = (date: string, opts: Intl.DateTimeFormatOptions = { weekday: "short", day: "numeric", month: "short" }) => new Intl.DateTimeFormat("en-GB", { ...opts, timeZone: "UTC" }).format(new Date(`${date}T00:00:00Z`));
export const prettyTime = (t: string) => { const m = toMinutes(t), h = Math.floor(m / 60); return `${h % 12 || 12}${m % 60 ? `:${String(m % 60).padStart(2, "0")}` : ""} ${h < 12 ? "am" : "pm"}`; };

type Rules = Pick<Settings, "hours" | "reservations">;
const closing = (open: number, close: number) => (close <= open ? close + 1440 : close);

/** Every bookable time on a date, before capacity is considered. */
export function slotsFor(date: string, { hours, reservations: r }: Rules, now = new Date()): string[] {
  if (!r.enabled || !/^\d{4}-\d{2}-\d{2}$/.test(date) || Number.isNaN(Date.parse(date))) return [];
  const here = localNow(hours.timezone, now);
  const ahead = daysBetween(here.date, date);
  const day = hours.days[weekday(date)];
  if (ahead < 0 || ahead > r.daysAhead || day.closed || hours.closedDates.includes(date)) return [];
  const open = toMinutes(day.open), last = Math.min(closing(open, toMinutes(day.close)) - r.lastSeatingMinutes, 1439);
  const earliest = here.minutes + r.leadHours * 60 - ahead * 1440;
  const out: string[] = [];
  for (let m = open; m <= last; m += r.slotMinutes) if (m >= earliest) out.push(toTime(m));
  return out;
}

export function isOpenNow({ hours }: Pick<Settings, "hours">, now = new Date()) {
  const here = localNow(hours.timezone, now);
  const check = (date: string, minutes: number) => {
    const d = hours.days[weekday(date)];
    if (d.closed || hours.closedDates.includes(date)) return false;
    const o = toMinutes(d.open);
    return minutes >= o && minutes < closing(o, toMinutes(d.close));
  };
  // The second check covers a service that runs past midnight.
  return check(here.date, here.minutes) || check(addDays(here.date, -1), here.minutes + 1440);
}
