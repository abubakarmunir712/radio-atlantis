"use client";

import { useState } from "react";
import { Icon } from "@/components/icons";

/** Album art from the radio server (arbitrary host), with a branded fallback. */
export function AlbumArt({
  src,
  alt,
  size,
  className = "",
  priority = false,
  lazy = false,
}: {
  src: string | null;
  alt: string;
  size: number;
  className?: string;
  priority?: boolean;
  lazy?: boolean;
}) {
  const [failed, setFailed] = useState<string | null>(null);
  const show = src && failed !== src;
  return (
    <div
      className={`relative shrink-0 overflow-hidden bg-gradient-to-br from-brand/40 to-accent/40 ${className}`}
      style={{ width: size, height: size }}
    >
      {show ? (
        // eslint-disable-next-line @next/next/no-img-element -- upstream host is not known at build time
        <img
          key={src}
          src={src}
          alt={alt}
          width={size}
          height={size}
          decoding="async"
          loading={lazy ? "lazy" : undefined}
          fetchPriority={priority ? "high" : undefined}
          onError={() => setFailed(src)}
          className="size-full object-cover"
        />
      ) : (
        <div className="grid size-full place-items-center text-fg/70" aria-hidden="true">
          <Icon name="radio" className="size-1/2 max-h-24 max-w-24 min-w-4" />
        </div>
      )}
    </div>
  );
}
