// Every user-facing string lives in en.ts (English, defines the keys) and
// nl.ts (Dutch, must have exactly the same keys). The visitor's language comes
// from the `lang` cookie, else Accept-Language (see server.ts). Read strings
// with `await getT()` on the server and `useT()` in client components.
// Use {placeholders} with fmt() for interpolation.

import { en } from "./en";
import { nl } from "./nl";

export const LOCALES = ["nl", "en"] as const;
export type Locale = (typeof LOCALES)[number];
// A Dutch station: Dutch unless the visitor asked for English.
export const DEFAULT_LOCALE: Locale = "nl";
export const LOCALE_COOKIE = "lang";
// Shown in the language switch, always in their own language.
export const LOCALE_NAMES: Record<Locale, string> = { nl: "Nederlands", en: "English" };

// The English shape with every string widened, so translations can differ.
type Widen<T> = T extends string ? string : { readonly [K in keyof T]: Widen<T[K]> };
export type Dict = Widen<typeof en>;

const dictionaries: Record<Locale, Dict> = { en, nl };

export function isLocale(v: unknown): v is Locale {
  return LOCALES.includes(v as Locale);
}

export function getDict(locale: Locale): Dict {
  return dictionaries[locale];
}

/** Replace {placeholders} in a dictionary string. */
export function fmt(template: string, vars: Record<string, string | number>): string {
  return template.replace(/\{(\w+)\}/g, (m, k: string) => (k in vars ? String(vars[k]) : m));
}

export function formatDate(d: Date | number, locale: Locale, opts: Intl.DateTimeFormatOptions = { dateStyle: "long" }, timeZone?: string) {
  return new Intl.DateTimeFormat(locale, { ...opts, timeZone }).format(d);
}
