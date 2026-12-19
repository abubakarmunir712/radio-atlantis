// Hand-drawn SVG doodles for the Sketch design. Purely decorative (aria-hidden).

/** A loose, double-stroked circle like one drawn with a marker. */
export function RoughCircle({ className = "" }: { className?: string }) {
  return (
    <svg viewBox="0 0 200 200" className={className} aria-hidden="true" fill="none" stroke="currentColor" strokeWidth="5" strokeLinecap="round">
      <path d="M100 12c52 2 86 34 86 86 0 54-38 92-90 90-50-2-84-38-84-88 0-46 30-80 78-86" />
      <path d="M62 20c-30 14-50 44-48 80" strokeWidth="3" opacity=".7" />
    </svg>
  );
}

/** A curvy arrow pointing left. */
export function ArrowDoodle({ className = "" }: { className?: string }) {
  return (
    <svg viewBox="0 0 160 90" className={className} aria-hidden="true" fill="none" stroke="currentColor" strokeWidth="4" strokeLinecap="round" strokeLinejoin="round">
      <path d="M150 20c-30-14-76-14-104 14-10 10-16 22-18 36" />
      <path d="M12 52l16 20 18-16" />
    </svg>
  );
}

/** A wavy underline. */
export function Squiggle({ className = "" }: { className?: string }) {
  return (
    <svg viewBox="0 0 300 24" preserveAspectRatio="none" className={className} aria-hidden="true" fill="none" stroke="currentColor" strokeWidth="5" strokeLinecap="round">
      <path d="M4 14c20-10 34 8 54 0s34-10 54 0 34 8 54 0 34-10 54 0 34 8 54 0" />
    </svg>
  );
}

/** A scribbled star / sparkle. */
export function StarDoodle({ className = "" }: { className?: string }) {
  return (
    <svg viewBox="0 0 100 100" className={className} aria-hidden="true" fill="none" stroke="currentColor" strokeWidth="5" strokeLinecap="round" strokeLinejoin="round">
      <path d="M50 8l10 30 32 2-26 18 10 32-26-20-26 20 10-32L8 40l32-2z" />
    </svg>
  );
}

/** A strip of masking tape. */
export function Tape({ className = "" }: { className?: string }) {
  return <span className={`sk-tape ${className}`} aria-hidden="true" />;
}
