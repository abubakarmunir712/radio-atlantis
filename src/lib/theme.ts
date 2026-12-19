import { fontStack } from "@/lib/fonts";
import type { FontKey } from "@/lib/fonts-list";
import { PRESETS, type PresetKey } from "@/lib/presets";
import type { Settings } from "@/lib/settings";

function luminance(hex: string): number {
  const n = parseInt(hex.slice(1), 16);
  const ch = [(n >> 16) & 255, (n >> 8) & 255, n & 255].map((c) => {
    const s = c / 255;
    return s <= 0.03928 ? s / 12.92 : ((s + 0.055) / 1.055) ** 2.4;
  });
  return 0.2126 * ch[0] + 0.7152 * ch[1] + 0.0722 * ch[2];
}

function contrast(a: string, b: string): number {
  const [x, y] = [luminance(a), luminance(b)].sort((p, q) => q - p);
  return (x + 0.05) / (y + 0.05);
}

/** Whichever of the two candidates reads better on `bg`. */
const pick = (bg: string, a: string, b: string) => (contrast(bg, a) >= contrast(bg, b) ? a : b);

/** First color that meets WCAG AA (4.5:1) on `bg`, else the best of them. */
function readable(bg: string, ...candidates: string[]): string {
  return candidates.find((c) => contrast(bg, c) >= 4.5) ?? candidates.reduce((best, c) => pick(bg, best, c));
}

/** The resolved look: colors + fonts + preset (structural tokens). */
export type Look = {
  preset: PresetKey;
  colorPrimary: string;
  colorAccent: string;
  colorBackground: string;
  colorInk: string;
  fontHeading: FontKey;
  fontBody: FontKey;
};

/** A preset with its own palette and fonts (used for the admin design preview). */
export function presetLook(key: PresetKey): Look {
  const p = PRESETS[key];
  return {
    preset: key,
    colorPrimary: p.colors.primary,
    colorAccent: p.colors.accent,
    colorBackground: p.colors.background,
    colorInk: p.colors.ink,
    fontHeading: p.fonts.heading,
    fontBody: p.fonts.body,
  };
}

/** The site's configured look (preset + colors/fonts from Settings). */
export function settingsLook(s: Settings): Look {
  return {
    preset: s.designPreset,
    colorPrimary: s.colorPrimary,
    colorAccent: s.colorAccent,
    colorBackground: s.colorBackground,
    colorInk: s.colorInk,
    fontHeading: s.fontHeading,
    fontBody: s.fontBody,
  };
}

/**
 * CSS custom properties for the brand. Values are validated hex colors from
 * the settings schema / preset table, so interpolating them into CSS is safe.
 *
 * --bg/--fg are the page and text colors; --panel is the header/footer/player
 * color. The *-ink / *-on-panel variants are the brand color where it reads as
 * text on that surface, otherwise a readable fallback (cyan on cream isn't).
 */
export function themeCss(l: Look): string {
  const preset = PRESETS[l.preset];
  const lightBg = luminance(l.colorBackground) > 0.4;
  const fg = l.colorInk;
  const panel = preset.panel;
  const onPanel = readable(panel, l.colorInk, l.colorBackground, "#ffffff", "#0b0b12");
  const vars: Record<string, string> = {
    "--brand": l.colorPrimary,
    "--brand-contrast": readable(l.colorPrimary, "#0b0b12", l.colorInk, "#ffffff"),
    "--brand-ink": readable(l.colorBackground, l.colorPrimary, l.colorAccent, fg),
    "--brand-on-panel": readable(panel, l.colorPrimary, l.colorAccent, onPanel),
    "--accent": l.colorAccent,
    "--accent-ink": readable(l.colorBackground, l.colorAccent, l.colorPrimary, fg),
    "--accent-contrast": readable(l.colorAccent, "#ffffff", "#0b0b12"),
    "--bg": l.colorBackground,
    "--fg": fg,
    "--panel": panel,
    "--on-panel": onPanel,
    "--danger": readable(l.colorBackground, "#b42318", "#f97066"),
    "--font-heading": fontStack(l.fontHeading),
    "--font-body": fontStack(l.fontBody),
    "--font-condensed": fontStack(preset.fonts.condensed),
    "--font-hand": fontStack("caveat"),
    "--font-mono": fontStack("jetbrains-mono"),
    "color-scheme": lightBg ? "light" : "dark",
  };
  return `:root{${Object.entries(vars)
    .map(([k, v]) => `${k}:${v}`)
    .join(";")}}`;
}
