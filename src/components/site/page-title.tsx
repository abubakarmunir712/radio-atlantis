/** Poster-style page heading: kicker, huge condensed title, heavy double rule. */
export function PageTitle({ title, kicker, children }: { title: string; kicker?: string; children?: React.ReactNode }) {
  return (
    <header className="mb-10 border-b-[6px] border-double border-fg pb-5">
      {kicker && <p className="kicker mb-2 text-brand-ink">{kicker}</p>}
      <h1 className="display text-[clamp(3rem,10vw,7.5rem)]">{title}</h1>
      {children && <div className="mt-4 max-w-2xl text-muted">{children}</div>}
    </header>
  );
}
