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
    <header className="sticky top-0 z-40 border-b border-border bg-bg/85 backdrop-blur-md">
      <div className="container-page flex h-16 items-center gap-4">
        <Link href="/" className="flex shrink-0 items-center gap-2 font-heading text-lg font-bold">
          {logoUrl ? (
            <Image src={logoUrl} alt={stationName} width={240} height={63} className="h-11 w-auto max-w-[170px] object-contain sm:h-13 sm:max-w-[240px]" priority />
          ) : (
            <>
              <span className="grid size-8 place-items-center rounded-lg bg-brand text-brand-contrast" aria-hidden="true">
                <Icon name="radio" className="size-5" />
              </span>
              <span>{stationName}</span>
            </>
          )}
        </Link>

        <nav aria-label={t.nav.main} className="ml-auto hidden md:block">
          <ul className="flex items-center gap-1">
            {nav.map((item) => (
              <li key={item.href}>
                <Link
                  href={item.href}
                  aria-current={isActive(item.href) ? "page" : undefined}
                  className={`rounded-full px-3 py-2 text-sm font-medium transition-colors ${
                    isActive(item.href) ? "bg-surface-2 text-fg" : "text-muted hover:text-fg"
                  }`}
                >
                  {item.label}
                </Link>
              </li>
            ))}
          </ul>
        </nav>
        <div className="ml-auto hidden sm:block md:ml-2">
          <OnAirBadge compact />
        </div>
        <button
          type="button"
          className="ml-auto grid size-10 place-items-center rounded-full hover:bg-surface-2 sm:ml-0 md:hidden"
          aria-expanded={open}
          aria-controls="mobile-nav"
          onClick={() => setOpen((o) => !o)}
        >
          <Icon name={open ? "x" : "menu"} />
          <span className="sr-only">{open ? t.common.closeMenu : t.common.menu}</span>
        </button>
      </div>
      <nav id="mobile-nav" aria-label={t.nav.main} className={`${open ? "block" : "hidden"} border-t border-border md:hidden`}>
        <ul className="container-page py-2">
          {nav.map((item) => (
            <li key={item.href}>
              <Link
                href={item.href}
                aria-current={isActive(item.href) ? "page" : undefined}
                className={`block rounded-lg px-3 py-3 text-base ${isActive(item.href) ? "bg-surface-2 font-semibold" : "text-muted"}`}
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
