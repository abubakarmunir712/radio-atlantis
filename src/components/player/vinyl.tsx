"use client";

import { AlbumArt } from "./album-art";

/**
 * A vinyl record with the song cover as its centre label; spins while the
 * stream plays. Without `size` it fills its (square) parent.
 */
export function Vinyl({ src, alt, size, spinning, priority = false }: { src: string | null; alt: string; size?: number; spinning: boolean; priority?: boolean }) {
  return (
    <div className={`vinyl shrink-0 ${size ? "" : "size-full"} ${spinning ? "vinyl-spin" : ""}`} style={size ? { width: size, height: size } : undefined}>
      <div className="vinyl-label">
        <AlbumArt src={src} alt={alt} size={size ? Math.round(size * 0.4) : 160} priority={priority} fill />
      </div>
    </div>
  );
}
