"use client";

import Link from "next/link";
import { usePathname } from "next/navigation";
import { useState } from "react";
import { Icon, type IconName } from "@/components/icons";
import { LanguageSwitch } from "@/components/language-switch";
import type { Dict } from "@/i18n/dictionary";
import { useT } from "@/i18n/client";
import { api } from "@/lib/client/api";
import { ToastProvider } from "./toast";

// `labelKey` points into t.admin.nav.
const NAV: { href: string; labelKey: keyof Dict["admin"]["nav"]; icon: IconName }[] = [
  { href: "/admin", labelKey: "dashboard", icon: "home" },
  { href: "/admin/posts", labelKey: "posts", icon: "pen" },
  { href: "/admin/media", labelKey: "media", icon: "image" },
  { href: "/admin/schedule", labelKey: "schedule", icon: "calendar" },
  { href: "/admin/djs", labelKey: "djs", icon: "users" },
  { href: "/admin/pages", labelKey: "pages", icon: "file" },
  { href: "/admin/messages", labelKey: "messages", icon: "inbox" },
  { href: "/admin/settings", labelKey: "settings", icon: "settings" },
  { href: "/admin/account", labelKey: "account", icon: "user" },
];

export function AdminShell({
  children,
  stationName,
  unread,
}: {
  children: React.ReactNode;
  stationName: string;
  unread: number;
}) {
  const t = useT();
  const pathname = usePathname();
  const [open, setOpen] = useState(false);
  // Close the mobile menu when the route changes.
  const [lastPath, setLastPath] = useState(pathname);
  if (lastPath !== pathname) {
    setLastPath(pathname);
    setOpen(false);
  }

  async function signOut() {
    await api("/api/admin/logout", { method: "POST" }).catch(() => {});
    // Full reload so no authed client state survives sign-out.
    // eslint-disable-next-line @next/next/no-location-assign-relative-destination
    window.location.assign("/admin/login");
  }

  const isActive = (href: string) => (href === "/admin" ? pathname === "/admin" : pathname.startsWith(href));

  return (
    <ToastProvider>
      <div className="min-h-dvh lg:grid lg:grid-cols-[15rem_minmax(0,1fr)]">
        <header className="sticky top-0 z-40 flex items-center justify-between border-b border-border bg-bg/95 px-4 py-3 backdrop-blur lg:hidden">
          <span className="font-heading font-bold">{stationName}</span>
          <button
            className="btn-ghost px-2"
            aria-expanded={open}
            aria-controls="admin-nav"
            onClick={() => setOpen((o) => !o)}
          >
            <Icon name={open ? "x" : "menu"} />
            <span className="sr-only">{open ? t.common.closeMenu : t.common.menu}</span>
          </button>
        </header>

        <aside
          id="admin-nav"
          className={`${open ? "block" : "hidden"} border-b border-border bg-surface lg:sticky lg:top-0 lg:block lg:h-dvh lg:border-r lg:border-b-0`}
        >
          <div className="flex h-full flex-col p-4">
            <div className="mb-6 hidden lg:block">
              <p className="font-heading text-lg font-bold">{stationName}</p>
              <p className="text-xs text-muted">{t.admin.title}</p>
            </div>
            <nav aria-label={t.admin.title} className="flex-1">
              <ul className="space-y-1">
                {NAV.map((item) => (
                  <li key={item.href}>
                    <Link
                      href={item.href}
                      aria-current={isActive(item.href) ? "page" : undefined}
                      className={`flex items-center gap-3 rounded-lg px-3 py-2 text-sm ${
                        isActive(item.href) ? "bg-fg font-semibold text-bg" : "text-muted hover:bg-surface-2 hover:text-fg"
                      }`}
                    >
                      <Icon name={item.icon} className="size-4.5" />
                      <span className="flex-1">{t.admin.nav[item.labelKey]}</span>
                      {item.href === "/admin/messages" && unread > 0 && (
                        <span className="rounded-full bg-brand px-2 text-xs font-bold text-brand-contrast">{unread}</span>
                      )}
                    </Link>
                  </li>
                ))}
              </ul>
            </nav>
            <div className="mt-6 space-y-1 border-t border-border pt-4">
              <LanguageSwitch className="mb-2 ml-3" />
              <a href="/" target="_blank" rel="noreferrer" className="flex items-center gap-3 rounded-lg px-3 py-2 text-sm text-muted hover:bg-surface-2 hover:text-fg">
                <Icon name="external" className="size-4.5" />
                {t.admin.viewSite}
              </a>
              <button onClick={signOut} className="flex w-full items-center gap-3 rounded-lg px-3 py-2 text-sm text-muted hover:bg-surface-2 hover:text-fg">
                <Icon name="logout" className="size-4.5" />
                {t.admin.signOut}
              </button>
            </div>
          </div>
        </aside>

        <main id="main" className="min-w-0 p-4 sm:p-6 lg:p-8">
          {children}
        </main>
      </div>
    </ToastProvider>
  );
}
