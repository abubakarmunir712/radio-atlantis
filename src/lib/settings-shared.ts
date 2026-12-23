// Settings schema shared by server code and admin client components (no DB imports).
import { z } from "zod";
import { FONT_KEYS } from "@/lib/fonts-list";

const hex = z.string().regex(/^#[0-9a-fA-F]{6}$/, "Use a hex color like #ff3366");

const httpUrl = z
  .string()
  .trim()
  .max(500)
  .refine((v) => v === "" || /^https?:\/\/[^\s"'<>]+$/i.test(v), "Must be an http(s) URL")
  .default("");

// Local upload (/uploads/...), bundled brand asset (/brand/...) or an absolute https URL.
const imageUrl = z
  .string()
  .trim()
  .max(500)
  .refine((v) => v === "" || /^\/(uploads|brand)\/[\w/.-]+$/.test(v) || /^https:\/\/[^\s"'<>]+$/i.test(v), "Invalid image URL");

export const SOCIAL_KEYS = [
  "facebook",
  "instagram",
  "x",
  "youtube",
  "tiktok",
  "soundcloud",
  "mixcloud",
  "discord",
  "whatsapp",
] as const;

export const socialsSchema = z
  .object(Object.fromEntries(SOCIAL_KEYS.map((k) => [k, httpUrl])) as Record<(typeof SOCIAL_KEYS)[number], typeof httpUrl>)
  .partial();

export const settingsSchema = z.object({
  stationName: z.string().trim().min(1).max(80).default("Radio Atlantis"),
  tagline: z.string().trim().max(160).default("Your music, live 24/7"),
  logoUrl: imageUrl.default("/brand/radio-atlantis-logo.webp"),
  faviconUrl: imageUrl.default(""),
  streamUrl: httpUrl,
  contactEmail: z.union([z.literal(""), z.email().max(200)]).default(""),
  footerText: z.string().trim().max(500).default(""),
  heroTitle: z.string().trim().max(120).default("Turn it up."),
  heroText: z.string().trim().max(400).default("Non-stop music, live shows and the best DJs — streaming around the clock."),
  // Dutch versions of the texts above; empty falls back to the English one.
  taglineNl: z.string().trim().max(160).default(""),
  heroTitleNl: z.string().trim().max(120).default(""),
  heroTextNl: z.string().trim().max(400).default(""),
  footerTextNl: z.string().trim().max(500).default(""),
  // Station slogan, shown in the pill at the top of the home page.
  slogan: z.string().trim().max(120).default("De Hardnekkige Doorbijter"),
  // Listener count shown to visitors: the real number, or a number that
  // drifts smoothly between min and max.
  listenerMode: z.enum(["real", "range"]).default("real"),
  listenerMin: z.number().int().min(0).max(100_000).default(2),
  listenerMax: z.number().int().min(0).max(100_000).default(45),
  // The moving ribbon on the home page: recent tracks, custom lines, or both.
  tickerMode: z.enum(["tracks", "custom", "both"]).default("tracks"),
  tickerText: z.string().trim().max(1000).default(""),
  // Artists whose tracks are jingles / station IDs: hidden from the ribbon,
  // the history and the playlist. One name per line.
  hideArtists: z.string().trim().max(1000).default("Radio Atlantis\nRadio Atlantis Rotterdam"),
  timezone: z
    .string()
    .trim()
    // The station is in Rotterdam.
    .default("Europe/Amsterdam")
    .refine((tz) => {
      try {
        new Intl.DateTimeFormat("en", { timeZone: tz });
        return true;
      } catch {
        return false;
      }
    }, "Unknown time zone"),
  // Radio Atlantis: logo cyan on a warm off-white, round and airy.
  colorPrimary: hex.default("#04d8ec"),
  colorAccent: hex.default("#0a6e7c"),
  colorBackground: hex.default("#f6f4ef"),
  colorInk: hex.default("#15181c"),
  fontHeading: z.enum(FONT_KEYS).default("urbanist"),
  fontBody: z.enum(FONT_KEYS).default("inter"),
  socials: socialsSchema.default({}),
});

export type Settings = z.infer<typeof settingsSchema>;

/** Settings with the Dutch texts swapped in for Dutch visitors (falling back to English). */
export function localizeSettings(s: Settings, locale: string): Settings {
  if (locale !== "nl") return s;
  return {
    ...s,
    tagline: s.taglineNl || s.tagline,
    heroTitle: s.heroTitleNl || s.heroTitle,
    heroText: s.heroTextNl || s.heroText,
    footerText: s.footerTextNl || s.footerText,
  };
}
// Partial update: every field optional and WITHOUT defaults, so fields that
// aren't sent keep their stored value instead of being reset.
export const settingsUpdateSchema = z.object(
  Object.fromEntries(
    Object.entries(settingsSchema.shape).map(([k, v]) => [k, (v instanceof z.ZodDefault ? v.unwrap() : v).optional()]),
  ),
) as unknown as z.ZodType<Partial<z.infer<typeof settingsSchema>>>;

/** True when the track's artist is on the "hide" list (jingles, station IDs). */
export function isHiddenTrack(track: { artist: string }, s: Pick<Settings, "hideArtists">): boolean {
  const artist = track.artist.trim().toLowerCase();
  if (!artist) return false;
  return s.hideArtists.split("\n").some((l) => l.trim().toLowerCase() === artist);
}
