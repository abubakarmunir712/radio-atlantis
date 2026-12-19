// Font choices available in Settings. Kept separate from fonts.ts (which uses
// next/font) so it can be imported by the settings schema and the admin UI.
export const FONT_KEYS = ["anton", "oswald", "archivo", "fraunces", "permanent-marker", "space-mono", "caveat", "orbitron", "exo-2", "jetbrains-mono", "inter", "space-grotesk", "outfit", "lora", "system"] as const;
export type FontKey = (typeof FONT_KEYS)[number];

export const FONT_LABELS: Record<FontKey, string> = {
  anton: "Anton (condensed display)",
  oswald: "Oswald (condensed)",
  archivo: "Archivo",
  fraunces: "Fraunces (serif display)",
  "permanent-marker": "Permanent Marker (hand-drawn)",
  "space-mono": "Space Mono (typewriter)",
  caveat: "Caveat (handwriting)",
  orbitron: "Orbitron (sci-fi display)",
  "exo-2": "Exo 2 (futuristic)",
  "jetbrains-mono": "JetBrains Mono (terminal)",
  inter: "Inter",
  "space-grotesk": "Space Grotesk",
  outfit: "Outfit",
  lora: "Lora (serif)",
  system: "System UI",
};
