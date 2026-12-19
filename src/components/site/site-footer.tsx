import Link from "next/link";
import { Icon } from "@/components/icons";
import { fmt, t } from "@/i18n/dictionary";
import type { Settings } from "@/lib/settings";
import { SOCIAL_KEYS } from "@/lib/settings";
import type { NavItem } from "./site-header";

export function SiteFooter({ settings, nav }: { settings: Settings; nav: NavItem[] }) {
  const socials = SOCIAL_KEYS.filter((k) => settings.socials[k]);
  return (
    <footer className="mt-16 border-t border-border bg-surface/50">
      <div className="container-page grid gap-8 py-10 sm:grid-cols-3">
        <div>
          <p className="font-heading text-lg font-bold">{settings.stationName}</p>
          <p className="mt-1 text-sm text-muted">{settings.tagline}</p>
          {settings.footerText && <p className="mt-4 text-sm whitespace-pre-line text-muted">{settings.footerText}</p>}
        </div>
        <nav aria-label={t.nav.footer}>
          <ul className="grid grid-cols-2 gap-2 text-sm">
            {nav.map((item) => (
              <li key={item.href}>
                <Link href={item.href} className="text-muted hover:text-fg">
                  {item.label}
                </Link>
              </li>
            ))}
            <li>
              <a href="/feed.xml" className="inline-flex items-center gap-1.5 text-muted hover:text-fg">
                <Icon name="rss" className="size-4" />
                {t.blog.rss}
              </a>
            </li>
          </ul>
        </nav>
        {socials.length > 0 && (
          <div>
            <p className="mb-2 text-sm font-semibold">{t.footer.follow}</p>
            <ul className="flex flex-wrap gap-2">
              {socials.map((k) => (
                <li key={k}>
                  <a
                    href={settings.socials[k]}
                    target="_blank"
                    rel="noopener noreferrer"
                    className="inline-block rounded-full border border-border px-3 py-1.5 text-xs text-muted hover:border-brand hover:text-fg"
                  >
                    {t.socials[k]}
                  </a>
                </li>
              ))}
            </ul>
          </div>
        )}
      </div>
      <p className="container-page pb-6 text-xs text-muted">
        {fmt(t.footer.rights, { year: new Date().getFullYear(), name: settings.stationName })}
      </p>
    </footer>
  );
}
