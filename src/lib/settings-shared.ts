// Settings schema shared by server code and admin client components (no DB imports).
import { z } from "zod";
import { FONT_KEYS } from "@/lib/fonts-list";
import { PRESET_KEYS } from "@/lib/presets";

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
  timezone: z
    .string()
    .trim()
    .default("UTC")
    .refine((tz) => {
      try {
        new Intl.DateTimeFormat("en", { timeZone: tz });
        return true;
      } catch {
        return false;
      }
    }, "Unknown time zone"),
  designPreset: z.enum(PRESET_KEYS).default("poster"),
  // Radio Atlantis: logo cyan on cream "paper" with deep ink panels.
  colorPrimary: hex.default("#04d8ec"),
  colorAccent: hex.default("#0a6e7c"),
  colorBackground: hex.default("#efe7d6"),
  colorInk: hex.default("#13232b"),
  fontHeading: z.enum(FONT_KEYS).default("anton"),
  fontBody: z.enum(FONT_KEYS).default("archivo"),
  socials: socialsSchema.default({}),
});

export type Settings = z.infer<typeof settingsSchema>;
// Partial update: every field optional and WITHOUT defaults, so fields that
// aren't sent keep their stored value instead of being reset.
export const settingsUpdateSchema = z.object(
  Object.fromEntries(
    Object.entries(settingsSchema.shape).map(([k, v]) => [k, (v instanceof z.ZodDefault ? v.unwrap() : v).optional()]),
  ),
) as unknown as z.ZodType<Partial<z.infer<typeof settingsSchema>>>;
