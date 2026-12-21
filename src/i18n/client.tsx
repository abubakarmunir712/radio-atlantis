"use client";

import { createContext, useContext } from "react";
import { DEFAULT_LOCALE, LOCALE_COOKIE, getDict, type Locale } from "./dictionary";

const LocaleContext = createContext<Locale>(DEFAULT_LOCALE);

/** Rendered once in the root layout with the locale picked on the server. */
export function I18nProvider({ locale, children }: { locale: Locale; children: React.ReactNode }) {
  return <LocaleContext.Provider value={locale}>{children}</LocaleContext.Provider>;
}

export function useLocale(): Locale {
  return useContext(LocaleContext);
}

/** The dictionary for the current locale. */
export function useT() {
  return getDict(useLocale());
}

/** Remember the choice for a year; the caller refreshes so the server re-renders. */
export function saveLocale(locale: Locale) {
  document.cookie = `${LOCALE_COOKIE}=${locale}; path=/; max-age=31536000; samesite=lax`;
}
