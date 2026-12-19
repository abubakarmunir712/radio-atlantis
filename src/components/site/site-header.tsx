"use client";

import Image from "next/image";
import Link from "next/link";
import { usePathname } from "next/navigation";
import { useState } from "react";
import { Icon } from "@/components/icons";
import { OnAirBadge } from "@/components/player/on-air-badge";
import { t } from "@/i18n/dictionary";

export type NavItem = { href: string; label: string };

export function SiteHeader({ stationName, logoUrl, nav }: { stationName: string; logoUrl: string; nav: NavItem[] }) {
  const pathname = usePathname();
  const [open, setOpen] = useState(false);
  // Close the mobile menu when the route changes.
  const [lastPath, setLastPath] = useState(pathname);
  if (lastPath !== pathname) {
    setLastPath(pathname);
    setOpen(false);
  }

  const isActive = (href: string) => (href === "/" ? pathname === "/" : pathname === href || pathname.startsWith(`${href}/`));

  return (
    <header className="sticky top-0 z-40 border-b-(length:--bw-accent) border-brand bg-panel text-on-panel">
      <div className="container-page flex h-16 items-center gap-4">
        <Link href="/" className="flex shrink-0 items-center gap-2">
          {logoUrl ? (
            <Image src={logoUrl} alt={stationName} width={240} height={63} className="h-10 w-auto max-w-[170px] object-contain sm:h-12 sm:max-w-[220px]" priority />
          ) : (
            <span className="display text-2xl text-brand-on-panel">{stationName}</span>
          )}
        </Link>

        <nav aria-label={t.nav.main} className="ml-auto hidden md:block">
          <ul className="flex items-center">
            {nav.map((item) => (
              <li key={item.href}>
                <Link
                  href={item.href}
                  aria-current={isActive(item.href) ? "page" : undefined}
                  className={`kicker block border-b-(length:--bw) px-3 py-2 transition-colors ${
                    isActive(item.href) ? "border-brand text-brand-on-panel" : "border-transparent text-on-panel hover:text-brand-on-panel"
                  }`}
                >
                  {item.label}
                </Link>
              </li>
            ))}
          </ul>
        </nav>
        <div className="ml-auto hidden sm:block md:ml-3">
          <OnAirBadge compact onPanel />
        </div>
        <button
          type="button"
          className="ml-auto grid size-10 place-items-center border-(length:--bw) border-on-panel/60 hover:border-brand hover:text-brand-on-panel sm:ml-0 md:hidden"
          aria-expanded={open}
          aria-controls="mobile-nav"
          onClick={() => setOpen((o) => !o)}
        >
          <Icon name={open ? "x" : "menu"} />
          <span className="sr-only">{open ? t.common.closeMenu : t.common.menu}</span>
        </button>
      </div>
      <nav id="mobile-nav" aria-label={t.nav.main} className={`${open ? "block" : "hidden"} border-t-(length:--bw) border-panel-border md:hidden`}>
        <ul className="container-page py-2">
          {nav.map((item) => (
            <li key={item.href} className="border-b border-panel-border last:border-0">
              <Link
                href={item.href}
                aria-current={isActive(item.href) ? "page" : undefined}
                className={`display block py-3 text-2xl ${isActive(item.href) ? "text-brand-on-panel" : "text-on-panel"}`}
              >
                {item.label}
              </Link>
            </li>
          ))}
        </ul>
      </nav>
    </header>
  );
}
