import { fontStack } from "@/lib/fonts";
import type { Settings } from "@/lib/settings";

function luminance(hex: string): number {
  const n = parseInt(hex.slice(1), 16);
  const ch = [(n >> 16) & 255, (n >> 8) & 255, n & 255].map((c) => {
    const s = c / 255;
    return s <= 0.03928 ? s / 12.92 : ((s + 0.055) / 1.055) ** 2.4;
  });
  return 0.2126 * ch[0] + 0.7152 * ch[1] + 0.0722 * ch[2];
}

function contrastText(hex: string): string {
  // Pick whichever of near-black / white has the higher WCAG contrast.
  const l = luminance(hex);
  return (l + 0.05) / 0.05 > 1.05 / (l + 0.05) ? "#0b0b12" : "#ffffff";
}

/**
 * CSS custom properties for the brand. Values are validated hex colors from
 * the settings schema, so interpolating them into CSS is safe.
 */
export function themeCss(s: Settings): string {
  const darkBg = luminance(s.colorBackground) < 0.2;
  const fg = darkBg ? "#f4f4f8" : "#14141c";
  const muted = darkBg ? "#a9a9bc" : "#55556a";
  return `:root{--brand:${s.colorPrimary};--brand-contrast:${contrastText(s.colorPrimary)};--accent:${s.colorAccent};--accent-contrast:${contrastText(s.colorAccent)};--bg:${s.colorBackground};--fg:${fg};--muted:${muted};--font-heading:${fontStack(s.fontHeading)};--font-body:${fontStack(s.fontBody)};color-scheme:${darkBg ? "dark" : "light"}}`;
}
