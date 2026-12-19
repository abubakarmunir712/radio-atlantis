import { Anton, Archivo, Caveat, Exo_2, Fraunces, Inter, JetBrains_Mono, Lora, Orbitron, Oswald, Outfit, Permanent_Marker, Space_Grotesk, Space_Mono } from "next/font/google";
import type { FontKey } from "./fonts-list";

// All options are self-hosted by next/font. preload is off because the active
// font is chosen at runtime in Settings; browsers only download faces in use.
const anton = Anton({ subsets: ["latin"], weight: "400", variable: "--font-anton", display: "swap", preload: false });
// Oswald is also the fixed "condensed" UI face (labels, nav, buttons).
const oswald = Oswald({ subsets: ["latin"], variable: "--font-oswald", display: "swap", preload: false });
const fraunces = Fraunces({ subsets: ["latin"], variable: "--font-fraunces", display: "swap", preload: false, style: ["normal", "italic"] });
const permanentMarker = Permanent_Marker({ subsets: ["latin"], weight: "400", variable: "--font-marker", display: "swap", preload: false });
const spaceMono = Space_Mono({ subsets: ["latin"], weight: ["400", "700"], variable: "--font-space-mono", display: "swap", preload: false });
const caveat = Caveat({ subsets: ["latin"], variable: "--font-caveat", display: "swap", preload: false });
const orbitron = Orbitron({ subsets: ["latin"], variable: "--font-orbitron", display: "swap", preload: false });
const exo2 = Exo_2({ subsets: ["latin"], variable: "--font-exo2", display: "swap", preload: false });
const jetbrains = JetBrains_Mono({ subsets: ["latin"], variable: "--font-jetbrains", display: "swap", preload: false });
const archivo = Archivo({ subsets: ["latin"], variable: "--font-archivo", display: "swap", preload: false });
const inter = Inter({ subsets: ["latin"], variable: "--font-inter", display: "swap", preload: false });
const spaceGrotesk = Space_Grotesk({ subsets: ["latin"], variable: "--font-space-grotesk", display: "swap", preload: false });
const outfit = Outfit({ subsets: ["latin"], variable: "--font-outfit", display: "swap", preload: false });
const lora = Lora({ subsets: ["latin"], variable: "--font-lora", display: "swap", preload: false });

export const fontVariables = [anton, oswald, archivo, fraunces, permanentMarker, spaceMono, caveat, orbitron, exo2, jetbrains, inter, spaceGrotesk, outfit, lora].map((f) => f.variable).join(" ");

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
    case "fraunces":
      return `var(--font-fraunces), Georgia, serif`;
    case "permanent-marker":
      return `var(--font-marker), "Comic Sans MS", cursive`;
    case "space-mono":
      return `var(--font-space-mono), ui-monospace, monospace`;
    case "caveat":
      return `var(--font-caveat), cursive`;
    case "orbitron":
      return `var(--font-orbitron), ${SYSTEM}`;
    case "exo-2":
      return `var(--font-exo2), ${SYSTEM}`;
    case "jetbrains-mono":
      return `var(--font-jetbrains), ui-monospace, monospace`;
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
