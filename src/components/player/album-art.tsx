"use client";

import { useEffect, useState } from "react";
import { Icon } from "@/components/icons";

const MAX_TRIES = 4;
const RETRY_MS = 8000;

/** Album art from the radio server (arbitrary host), with a branded fallback. */
export function AlbumArt({
  src,
  alt,
  size,
  className = "",
  priority = false,
  lazy = false,
  fill = false,
}: {
  src: string | null;
  alt: string;
  size: number;
  className?: string;
  priority?: boolean;
  lazy?: boolean;
  /** Fill the parent instead of a fixed square. */
  fill?: boolean;
}) {
  // Covers can still be downloading server-side; retry a few times before giving up.
  const [err, setErr] = useState<{ src: string; tries: number } | null>(null);
  const tries = err?.src === src ? err.tries : 0;
  const [retry, setRetry] = useState(0);
  const waiting = err?.src === src && tries <= MAX_TRIES && retry < tries;
  useEffect(() => {
    if (!waiting) return;
    const id = setTimeout(() => setRetry(tries), RETRY_MS);
    return () => clearTimeout(id);
  }, [waiting, tries]);
  const show = src && tries <= MAX_TRIES && !waiting;
  const url = src && tries > 0 ? `${src}${src.includes("?") ? "&" : "?"}try=${tries}` : src;
  return (
    <div
      className={`relative shrink-0 overflow-hidden bg-brand ${fill ? "size-full" : ""} ${className}`}
      style={fill ? undefined : { width: size, height: size }}
    >
      {show ? (
        // eslint-disable-next-line @next/next/no-img-element -- upstream host is not known at build time
        <img
          key={url}
          src={url ?? undefined}
          alt={alt}
          width={size}
          height={size}
          decoding="async"
          loading={lazy ? "lazy" : undefined}
          fetchPriority={priority ? "high" : undefined}
          onError={() => setErr({ src: src!, tries: tries + 1 })}
          className="size-full object-cover"
        />
      ) : (
        <div className="grid size-full place-items-center text-brand-contrast/80" aria-hidden="true">
          <Icon name="radio" className="size-1/2 max-h-24 max-w-24 min-w-4" />
        </div>
      )}
    </div>
  );
}
