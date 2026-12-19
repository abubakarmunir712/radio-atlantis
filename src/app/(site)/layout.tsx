import { t } from "@/i18n/dictionary";
import { getSessionUser } from "@/lib/auth/session";
import { cookies } from "next/headers";
import { resolveLook } from "@/lib/look";
import { PREVIEW_COOKIE } from "@/lib/presets";
import { DesignSwitcher } from "@/components/site/design-switcher";
import { navPages } from "@/lib/queries/pages";
import { getSettings } from "@/lib/settings";
import { PlayerBar } from "@/components/player/player-bar";
import { SiteFooter } from "@/components/site/site-footer";
import { SiteHeader, type NavItem } from "@/components/site/site-header";

export default async function SiteLayout({ children }: { children: React.ReactNode }) {
  const s = getSettings();
  const admin = await getSessionUser();
  const activePreset = (await resolveLook()).preset;
  const previewing = (await cookies()).has(PREVIEW_COOKIE);
  const nav: NavItem[] = [
    { href: "/", label: t.nav.home },
    { href: "/blog", label: t.nav.blog },
    { href: "/schedule", label: t.nav.schedule },
    { href: "/djs", label: t.nav.djs },
    ...navPages().map((p) => ({ href: `/${p.slug}`, label: p.title })),
    { href: "/contact", label: t.nav.contact },
  ];

  return (
    <div className="site flex min-h-dvh flex-col pb-[var(--player-h)]">
      <a
        href="#main"
        className="kicker sr-only z-[60] border-(length:--bw) border-line bg-brand px-4 py-2 text-brand-contrast focus:not-sr-only focus:fixed focus:top-2 focus:left-2"
      >
        {t.common.skipToContent}
      </a>
      <SiteHeader stationName={s.stationName} logoUrl={s.logoUrl} nav={nav} />
      <main id="main" className="flex-1">
        {children}
      </main>
      <SiteFooter settings={s} nav={nav} />
      <PlayerBar stationName={s.stationName} />
      {/* Shown to admins, and to anyone who opened a ?design= preview link. */}
      {(admin || previewing) && <DesignSwitcher active={activePreset} siteDefault={s.designPreset} admin={!!admin} />}
    </div>
  );
}
