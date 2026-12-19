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
  colorPrimary: hex.default("#ff3d6e"),
  colorAccent: hex.default("#7c5cff"),
  colorBackground: hex.default("#0b0b12"),
  fontHeading: z.enum(FONT_KEYS).default("space-grotesk"),
  fontBody: z.enum(FONT_KEYS).default("inter"),
  socials: socialsSchema.default({}),
});

export type Settings = z.infer<typeof settingsSchema>;
export const settingsUpdateSchema = settingsSchema.partial();
