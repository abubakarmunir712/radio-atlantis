"use client";

import Image from "next/image";
import Link from "next/link";
import { usePathname } from "next/navigation";
import { useEffect, useRef, useState } from "react";
import { createPortal } from "react-dom";
import { Icon } from "@/components/icons";
import { LanguageSwitch } from "@/components/language-switch";
import { OnAirBadge } from "@/components/player/on-air-badge";
import { useT } from "@/i18n/client";

export type NavItem = { href: string; label: string };

export function SiteHeader({ stationName, logoUrl, nav }: { stationName: string; logoUrl: string; nav: NavItem[] }) {
  const t = useT();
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
        {/* Between md and lg the nav fills the pill; the footer has the switch there. */}
        <div className="hidden lg:block">
          <LanguageSwitch />
        </div>
        <button
          type="button"
          className="ml-auto grid size-11 place-items-center rounded-full transition-colors hover:bg-on-panel/10 hover:text-brand-on-panel sm:ml-0 md:hidden"
          aria-expanded={open}
          aria-controls="mobile-nav"
          aria-haspopup="dialog"
          onClick={() => setOpen(true)}
        >
          <Icon name="menu" />
          <span className="sr-only">{t.common.menu}</span>
        </button>
      </div>
      {open && (
        <MobileMenu
          nav={nav}
          isActive={isActive}
          stationName={stationName}
          logoUrl={logoUrl}
          onClose={() => setOpen(false)}
        />
      )}
    </header>
  );
}

/**
 * Full-screen mobile menu. Rendered into <body> so it covers the whole page
 * in every design (the header itself may be a floating pill).
 */
function MobileMenu({
  nav,
  isActive,
  stationName,
  logoUrl,
  onClose,
}: {
  nav: NavItem[];
  isActive: (href: string) => boolean;
  stationName: string;
  logoUrl: string;
  onClose: () => void;
}) {
  const t = useT();
  const firstLink = useRef<HTMLAnchorElement>(null);

  useEffect(() => {
    // Lock background scroll, close on Escape, move focus into the menu.
    const prev = document.body.style.overflow;
    document.body.style.overflow = "hidden";
    const onKey = (e: KeyboardEvent) => e.key === "Escape" && onClose();
    document.addEventListener("keydown", onKey);
    firstLink.current?.focus();
    return () => {
      document.body.style.overflow = prev;
      document.removeEventListener("keydown", onKey);
    };
  }, [onClose]);

  return createPortal(
    <div id="mobile-nav" role="dialog" aria-modal="true" aria-label={t.nav.main} className="mobile-menu fixed inset-0 z-[90] flex flex-col overflow-y-auto bg-panel text-on-panel md:hidden">
      <div className="container-page flex h-16 shrink-0 items-center justify-between">
        <Link href="/" onClick={onClose} className="flex items-center">
          {logoUrl ? (
            <Image src={logoUrl} alt={stationName} width={240} height={63} className="h-10 w-auto max-w-[170px] object-contain" />
          ) : (
            <span className="display text-2xl text-brand-on-panel">{stationName}</span>
          )}
        </Link>
        <button type="button" onClick={onClose} className="grid size-11 place-items-center rounded-full transition-colors hover:bg-on-panel/10 hover:text-brand-on-panel">
          <Icon name="x" />
          <span className="sr-only">{t.common.closeMenu}</span>
        </button>
      </div>
      <nav aria-label={t.nav.main} className="container-page flex-1 py-6">
        <ul>
          {nav.map((item, i) => (
            <li key={item.href} className="border-b border-panel-border last:border-0">
              <Link
                ref={i === 0 ? firstLink : undefined}
                href={item.href}
                onClick={onClose}
                aria-current={isActive(item.href) ? "page" : undefined}
                className={`display flex items-center justify-between py-4 text-4xl ${isActive(item.href) ? "text-brand-on-panel" : "text-on-panel"}`}
              >
                {item.label}
                <Icon name="chevronRight" className="size-6 opacity-50" />
              </Link>
            </li>
          ))}
        </ul>
      </nav>
      <div className="container-page flex flex-wrap items-center justify-between gap-4 pb-[calc(var(--player-h)+2rem)]">
        <OnAirBadge onPanel />
        <LanguageSwitch />
      </div>
    </div>,
    document.body,
  );
}
