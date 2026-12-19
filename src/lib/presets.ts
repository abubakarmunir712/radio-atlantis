import type { FontKey } from "./fonts-list";

// Design presets. Each has its own home layout (components/home/*), palette and
// fonts, plus a `data-preset` attribute that switches the structural tokens and
// per-design styling in globals.css for every other page.
// Shared by server and client (no imports with side effects).

export const PRESET_KEYS = ["poster", "sketch", "breeze"] as const;
export type PresetKey = (typeof PRESET_KEYS)[number];

export type Preset = {
  label: string;
  description: string;
  colors: { primary: string; accent: string; background: string; ink: string };
  /** Header/footer/player bar color. */
  panel: string;
  fonts: { heading: FontKey; body: FontKey; condensed: FontKey };
};

export const PRESETS: Record<PresetKey, Preset> = {
  poster: {
    label: "Poster",
    description: "Retro record-poster: cream paper, ink panels, giant condensed type.",
    colors: { primary: "#04d8ec", accent: "#0a6e7c", background: "#efe7d6", ink: "#13232b" },
    panel: "#13232b",
    fonts: { heading: "anton", body: "archivo", condensed: "oswald" },
  },
  sketch: {
    label: "Sketch",
    description: "Brutalist hand-drawn: marker type, wobbly ink lines, tape and highlighter.",
    colors: { primary: "#04d8ec", accent: "#0a6e7c", background: "#fbfaf3", ink: "#111111" },
    panel: "#111111",
    fonts: { heading: "permanent-marker", body: "space-mono", condensed: "space-mono" },
  },
  breeze: {
    label: "Breeze",
    description: "Round and airy: pill shapes, soft shadows, big friendly type, floating player.",
    colors: { primary: "#04d8ec", accent: "#0a6e7c", background: "#f6f4ef", ink: "#15181c" },
    panel: "#15181c",
    fonts: { heading: "urbanist", body: "inter", condensed: "urbanist" },
  },
};

export const PREVIEW_COOKIE = "design_preview";

export function isPresetKey(v: unknown): v is PresetKey {
  return typeof v === "string" && (PRESET_KEYS as readonly string[]).includes(v);
}
