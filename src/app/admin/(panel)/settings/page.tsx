import { SettingsForm } from "@/components/admin/SettingsForm";
import { Head, one, Tabs, type Query } from "@/components/admin/ui";
import { requireStaffPage } from "@/lib/auth";
import { readSettings } from "@/lib/settings";
import type { SettingsKey } from "@/lib/settings-schema";
export const metadata = { title: "Settings" };
const TABS: { v: SettingsKey; l: string }[] = [{ v: "contact", l: "Contact" }, { v: "hours", l: "Opening hours" }, { v: "ordering", l: "Ordering" }, { v: "reservations", l: "Bookings" }, { v: "brand", l: "Brand" }, { v: "navigation", l: "Navigation" }];
export default async function Page({ searchParams }: Query) {
  await requireStaffPage("settings");
  const raw = one((await searchParams).tab), tab = TABS.find((t) => t.v === raw)?.v ?? "contact";
  return <><Head title="Settings" /><Tabs active={tab} items={TABS} href={(v) => `/admin/settings?tab=${v}`} /><SettingsForm key={tab} tab={tab} initial={await readSettings()} zones={Intl.supportedValuesOf("timeZone")} /></>;
}
