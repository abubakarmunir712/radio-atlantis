import Link from "next/link";
import { Icon } from "@/components/icons";
import { LanguageSwitch } from "@/components/language-switch";
import { fmt } from "@/i18n/dictionary";
import { getT } from "@/i18n/server";
import type { Settings } from "@/lib/settings";
import { SOCIAL_KEYS } from "@/lib/settings";
import type { NavItem } from "./site-header";

export async function SiteFooter({ settings, nav }: { settings: Settings; nav: NavItem[] }) {
  const t = await getT();
  const socials = SOCIAL_KEYS.filter((k) => settings.socials[k]);
  return (
    <footer className="mt-20 border-t-(length:--bw-accent) border-brand bg-panel text-on-panel">
      <div className="container-page overflow-hidden pt-10">
        {/* Big station wordmark. */}
        <p className="display text-[clamp(3.25rem,13vw,10rem)] text-brand-on-panel" aria-hidden="true">
          {settings.stationName}
        </p>
      </div>
      <div className="container-page">
        <div className="grid gap-8 border-t border-panel-border py-10 sm:grid-cols-3">
          <div>
            <p className="kicker text-brand-on-panel">{settings.tagline}</p>
            {settings.footerText && <p className="mt-3 text-sm whitespace-pre-line text-panel-muted">{settings.footerText}</p>}
          </div>
          <nav aria-label={t.nav.footer}>
            <ul className="grid grid-cols-2 gap-x-4 gap-y-2">
              {nav.map((item) => (
                <li key={item.href}>
                  <Link href={item.href} className="kicker text-on-panel hover:text-brand-on-panel">
                    {item.label}
                  </Link>
                </li>
              ))}
              <li>
                <a href="/feed.xml" className="kicker inline-flex items-center gap-1.5 text-on-panel hover:text-brand-on-panel">
                  <Icon name="rss" className="size-4" />
                  {t.blog.rss}
                </a>
              </li>
            </ul>
          </nav>
          {socials.length > 0 && (
            <div>
              <p className="kicker mb-3 text-panel-muted">{t.footer.follow}</p>
              <ul className="flex flex-wrap gap-2">
                {socials.map((k) => (
                  <li key={k}>
                    <a
                      href={settings.socials[k]}
                      target="_blank"
                      rel="noopener noreferrer"
                      className="kicker inline-block rounded-full border border-on-panel/30 px-3.5 py-1.5 transition-colors hover:border-brand hover:bg-brand hover:text-brand-contrast"
                    >
                      {t.socials[k]}
                    </a>
                  </li>
                ))}
              </ul>
            </div>
          )}
        </div>
      </div>
      <div className="container-page flex flex-wrap items-center justify-between gap-4 border-t-(length:--bw) border-panel-border py-5">
        <p className="kicker text-panel-muted">{fmt(t.footer.rights, { year: new Date().getFullYear(), name: settings.stationName })}</p>
        <div className="lg:hidden">
          <LanguageSwitch />
        </div>
      </div>
    </footer>
  );
}
