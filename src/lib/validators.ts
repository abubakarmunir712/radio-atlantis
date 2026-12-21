import { z } from "zod";
import { TIME_RE } from "@/lib/schedule";
import { SLUG_RE } from "@/lib/slug";

const httpUrl = z
  .string()
  .trim()
  .max(500)
  .refine((v) => v === "" || /^https?:\/\/[^\s"'<>]+$/i.test(v), "Must be an http(s) URL");

export const showInput = z.object({
  day: z.number().int().min(0).max(6),
  startTime: z.string().regex(TIME_RE, "Use HH:MM"),
  endTime: z.string().regex(TIME_RE, "Use HH:MM"),
  name: z.string().trim().min(1).max(120),
  description: z.string().trim().max(1000).default(""),
  djId: z.number().int().positive().nullable().default(null),
});

export const DJ_SOCIALS = ["website", "instagram", "facebook", "x", "tiktok", "youtube", "soundcloud", "mixcloud"] as const;

export const djInput = z.object({
  name: z.string().trim().min(1).max(120),
  slug: z.string().trim().toLowerCase().max(100).refine((s) => s === "" || SLUG_RE.test(s), "Use lowercase letters, numbers and hyphens").default(""),
  sonicUsername: z.string().trim().max(120).default(""),
  role: z.string().trim().max(120).default(""),
  bio: z.string().trim().max(3000).default(""),
  photoMediaId: z.number().int().positive().nullable().default(null),
  socials: z.partialRecord(z.enum(DJ_SOCIALS), httpUrl).default({}),
  active: z.boolean().default(true),
});

// Slugs that would collide with real routes at the site root.
export const RESERVED_SLUGS = new Set([
  "admin", "api", "blog", "schedule", "playlist", "djs", "contact", "uploads", "feed.xml", "sitemap.xml", "robots.txt",
  "icon.svg", "favicon.ico", "_next", "preview", "login", "rss", "feed",
]);

export const pageInput = z.object({
  title: z.string().trim().min(1).max(200),
  slug: z
    .string()
    .trim()
    .toLowerCase()
    .min(1)
    .max(100)
    .regex(SLUG_RE, "Use lowercase letters, numbers and hyphens")
    .refine((s) => !RESERVED_SLUGS.has(s), "reserved"),
  contentHtml: z.string().max(1_000_000).default(""),
  seoTitle: z.string().trim().max(120).default(""),
  seoDescription: z.string().trim().max(320).default(""),
  published: z.boolean().default(true),
  showInNav: z.boolean().default(false),
  sortOrder: z.number().int().min(-1000).max(1000).default(0),
});

export const contactInput = z.object({
  name: z.string().trim().min(1).max(120),
  email: z.email().trim().max(200),
  subject: z.string().trim().max(200).default(""),
  message: z.string().trim().min(5).max(5000),
  // Honeypot: real users never see or fill this.
  website: z.string().max(500).optional(),
});
