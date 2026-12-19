import { Anton, Archivo, Inter, Lora, Oswald, Outfit, Space_Grotesk } from "next/font/google";
import type { FontKey } from "./fonts-list";

// All options are self-hosted by next/font. preload is off because the active
// font is chosen at runtime in Settings; browsers only download faces in use.
const anton = Anton({ subsets: ["latin"], weight: "400", variable: "--font-anton", display: "swap", preload: false });
// Oswald is also the fixed "condensed" UI face (labels, nav, buttons).
const oswald = Oswald({ subsets: ["latin"], variable: "--font-oswald", display: "swap", preload: false });
const archivo = Archivo({ subsets: ["latin"], variable: "--font-archivo", display: "swap", preload: false });
const inter = Inter({ subsets: ["latin"], variable: "--font-inter", display: "swap", preload: false });
const spaceGrotesk = Space_Grotesk({ subsets: ["latin"], variable: "--font-space-grotesk", display: "swap", preload: false });
const outfit = Outfit({ subsets: ["latin"], variable: "--font-outfit", display: "swap", preload: false });
const lora = Lora({ subsets: ["latin"], variable: "--font-lora", display: "swap", preload: false });

export const fontVariables = [anton, oswald, archivo, inter, spaceGrotesk, outfit, lora].map((f) => f.variable).join(" ");

const SYSTEM = 'ui-sans-serif, system-ui, -apple-system, "Segoe UI", Roboto, sans-serif';
const CONDENSED = '"Arial Narrow", "Roboto Condensed", sans-serif-condensed, sans-serif';

export function fontStack(key: FontKey): string {
  switch (key) {
    case "anton":
      return `var(--font-anton), Impact, ${CONDENSED}`;
    case "oswald":
      return `var(--font-oswald), ${CONDENSED}`;
    case "archivo":
      return `var(--font-archivo), ${SYSTEM}`;
    case "inter":
      return `var(--font-inter), ${SYSTEM}`;
    case "space-grotesk":
      return `var(--font-space-grotesk), ${SYSTEM}`;
    case "outfit":
      return `var(--font-outfit), ${SYSTEM}`;
    case "lora":
      return `var(--font-lora), Georgia, serif`;
    default:
      return SYSTEM;
  }
}

export const condensedStack = `var(--font-oswald), ${CONDENSED}`;
