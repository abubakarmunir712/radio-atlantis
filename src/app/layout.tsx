import type { Metadata, Viewport } from "next";
import { I18nProvider } from "@/i18n/client";
import { getLocale } from "@/i18n/server";
import { siteUrl } from "@/lib/env";
import { fontVariables } from "@/lib/fonts";
import { effectiveStreamUrl, getLocalizedSettings, getSettings } from "@/lib/settings";
import { themeCss } from "@/lib/theme";
import { RadioProviders } from "@/components/player/radio-providers";
import "./globals.css";

// Content comes from SQLite and changes at runtime; render on each request.
export const dynamic = "force-dynamic";

export async function generateMetadata(): Promise<Metadata> {
  const s = await getLocalizedSettings();
  return {
    metadataBase: new URL(siteUrl()),
    title: { default: `${s.stationName} — ${s.tagline}`, template: `%s · ${s.stationName}` },
    description: s.tagline,
    applicationName: s.stationName,
    icons: { icon: s.faviconUrl || "/icon.svg" },
    openGraph: {
      type: "website",
      siteName: s.stationName,
      title: s.stationName,
      description: s.tagline,
      ...(s.logoUrl ? { images: [{ url: s.logoUrl }] } : {}),
    },
    twitter: { card: "summary_large_image", title: s.stationName, description: s.tagline },
    alternates: { types: { "application/rss+xml": [{ url: "/feed.xml", title: `${s.stationName} RSS` }] } },
  };
}

export async function generateViewport(): Promise<Viewport> {
  return { themeColor: getSettings().colorBackground, width: "device-width", initialScale: 1 };
}

export default async function RootLayout({ children }: LayoutProps<"/">) {
  const s = getSettings();
  const locale = await getLocale();
  return (
    <html lang={locale} className={fontVariables}>
      <head>
        <style id="theme" dangerouslySetInnerHTML={{ __html: themeCss(s) }} />
      </head>
      <body className="min-h-dvh antialiased">
        <I18nProvider locale={locale}>
          <RadioProviders streamUrl={effectiveStreamUrl(s)} stationName={s.stationName} artwork={s.logoUrl}>
            {children}
          </RadioProviders>
        </I18nProvider>
      </body>
    </html>
  );
}
