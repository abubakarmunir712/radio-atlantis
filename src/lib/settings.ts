import { db, schema } from "@/db";
import { getLocale } from "@/i18n/server";
import { env } from "@/lib/env";
import { localizeSettings, settingsSchema, type Settings, type settingsUpdateSchema } from "./settings-shared";
import type { z } from "zod";

export { localizeSettings, SOCIAL_KEYS, settingsSchema, settingsUpdateSchema, socialsSchema, type Settings } from "./settings-shared";

/** All settings with defaults applied. Invalid stored values fall back to defaults. */
export function getSettings(): Settings {
  const rows = db().select().from(schema.settings).all();
  const raw: Record<string, unknown> = {};
  for (const r of rows) {
    try {
      raw[r.key] = JSON.parse(r.value);
    } catch {}
  }
  const shape = settingsSchema.shape;
  const out: Record<string, unknown> = {};
  for (const key of Object.keys(shape) as (keyof typeof shape)[]) {
    const parsed = shape[key].safeParse(raw[key]);
    out[key] = parsed.success ? parsed.data : shape[key].parse(undefined);
  }
  return out as Settings;
}

/** Settings for rendering the public site in the visitor's language. */
export async function getLocalizedSettings(): Promise<Settings> {
  return localizeSettings(getSettings(), await getLocale());
}

export function saveSettings(update: z.infer<typeof settingsUpdateSchema>): Settings {
  const d = db();
  d.transaction((tx) => {
    for (const [key, value] of Object.entries(update)) {
      if (value === undefined) continue;
      tx.insert(schema.settings)
        .values({ key, value: JSON.stringify(value) })
        .onConflictDoUpdate({ target: schema.settings.key, set: { value: JSON.stringify(value) } })
        .run();
    }
  });
  return getSettings();
}

/** Stream URL from settings (admin override) or env. */
export function effectiveStreamUrl(s: Settings = getSettings()): string {
  return s.streamUrl || env().STREAM_URL;
}
