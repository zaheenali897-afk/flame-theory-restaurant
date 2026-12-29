import "server-only";
import { revalidateTag, unstable_cache } from "next/cache";
import { db } from "./db";
import { DEFAULT_SETTINGS, settingsSchema, type Settings, type SettingsKey } from "./settings-schema";

/** Mutations must be visible on the next request, so tags expire immediately. */
export const expire = (...tags: string[]) => tags.forEach((t) => revalidateTag(t, { expire: 0 }));

/** Theme colours are merged one by one, so a palette saved by an older release cannot discard the whole brand record. */
const withDefaults = (key: SettingsKey, value: object) => ({ ...DEFAULT_SETTINGS[key], ...value, ...(key === "brand" && { theme: { ...DEFAULT_SETTINGS.brand.theme, ...(value as Partial<Settings["brand"]>).theme } }) });

export async function readSettings(): Promise<Settings> {
  const rows = await db.setting.findMany();
  const out = structuredClone(DEFAULT_SETTINGS) as Record<string, unknown>;
  for (const row of rows) {
    if (!(row.key in settingsSchema.shape)) continue;
    const key = row.key as SettingsKey;
    // New fields added in a later release fall back to their defaults.
    const merged = settingsSchema.shape[key].safeParse(withDefaults(key, row.value as object));
    if (merged.success) out[key] = merged.data;
  }
  return out as Settings;
}

export const getSettings = unstable_cache(readSettings, ["settings", "ember"], { tags: ["settings"], revalidate: 300 });
