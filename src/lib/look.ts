import { cookies } from "next/headers";
import { isPresetKey, PREVIEW_COOKIE } from "@/lib/presets";
import { getSettings } from "@/lib/settings";
import { presetLook, settingsLook, type Look } from "@/lib/theme";

/**
 * The active look for this request: a design preview chosen with the admin
 * design switcher (cookie, this browser only), otherwise the site-wide preset
 * and colors from Settings.
 */
export async function resolveLook(): Promise<Look> {
  const s = getSettings();
  const preview = (await cookies()).get(PREVIEW_COOKIE)?.value;
  return isPresetKey(preview) && preview !== s.designPreset ? presetLook(preview) : settingsLook(s);
}
