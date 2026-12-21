"use client";

import { useSyncExternalStore } from "react";
import { DEFAULT_LOCALE, LOCALE_COOKIE, getDict, isLocale, type Locale } from "@/i18n/dictionary";

// Outside the root layout there is no I18nProvider, so read the cookie directly.
function cookieLocale(): Locale {
  const v = document.cookie.match(new RegExp(`(?:^|; )${LOCALE_COOKIE}=([^;]*)`))?.[1];
  return isLocale(v) ? v : DEFAULT_LOCALE;
}
const noSubscribe = () => () => {};

// Last-resort boundary: replaces the root layout, so it can't rely on settings or CSS.
export default function GlobalError({ reset }: { error: Error; reset: () => void }) {
  const locale = useSyncExternalStore(noSubscribe, cookieLocale, () => DEFAULT_LOCALE);
  const t = getDict(locale);
  return (
    <html lang={locale}>
      <body style={{ margin: 0, minHeight: "100dvh", display: "grid", placeItems: "center", background: "#0b0b12", color: "#f4f4f8", fontFamily: "system-ui, sans-serif", textAlign: "center" }}>
        <div>
          <h1 style={{ fontSize: "1.75rem" }}>{t.errors.serverTitle}</h1>
          <p style={{ color: "#a9a9bc" }}>{t.errors.serverText}</p>
          <button onClick={reset} style={{ marginTop: 16, padding: "8px 16px", borderRadius: 999, border: 0, background: "#ff3d6e", color: "#0b0b12", fontWeight: 600, cursor: "pointer" }}>
            {t.common.retry}
          </button>
        </div>
      </body>
    </html>
  );
}
