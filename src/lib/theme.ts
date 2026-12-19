import { condensedStack, fontStack } from "@/lib/fonts";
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

/**
 * CSS custom properties for the brand. Values are validated hex colors from
 * the settings schema, so interpolating them into CSS is safe.
 *
 * --bg/--fg are the page ("paper") and text ("ink") colors; --panel areas
 * (header, footer, player) invert them. --brand-ink is the brand color when it is readable as text on
 * the page, otherwise the accent (e.g. cyan on cream isn't legible).
 */
export function themeCss(s: Settings): string {
  const lightBg = luminance(s.colorBackground) > 0.4;
  const fg = lightBg ? s.colorInk : "#f4f1ea";
  const panel = lightBg ? s.colorInk : "#05080a";
  const vars: Record<string, string> = {
    "--brand": s.colorPrimary,
    "--brand-contrast": readable(s.colorPrimary, s.colorInk, "#0b0b12", "#ffffff"),
    "--brand-ink": readable(s.colorBackground, s.colorPrimary, s.colorAccent, fg),
    "--accent": s.colorAccent,
    "--accent-contrast": readable(s.colorAccent, "#ffffff", s.colorInk),
    "--bg": s.colorBackground,
    "--fg": fg,
    "--panel": panel,
    "--on-panel": readable(panel, s.colorBackground, "#ffffff"),
    "--danger": readable(s.colorBackground, "#b42318", "#f97066"),
    "--font-heading": fontStack(s.fontHeading),
    "--font-body": fontStack(s.fontBody),
    "--font-condensed": condensedStack,
    "color-scheme": lightBg ? "light" : "dark",
  };
  return `:root{${Object.entries(vars)
    .map(([k, v]) => `${k}:${v}`)
    .join(";")}}`;
}
