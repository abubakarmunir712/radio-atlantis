"use client";

import { useRouter } from "next/navigation";
import { useTransition } from "react";
import { LOCALES, LOCALE_NAMES } from "@/i18n/dictionary";
import { saveLocale, useLocale, useT } from "@/i18n/client";

/** Small NL/EN pill toggle. Stores the choice in a cookie and re-renders on the server. */
export function LanguageSwitch({ className = "" }: { className?: string }) {
  const t = useT();
  const locale = useLocale();
  const router = useRouter();
  const [pending, startTransition] = useTransition();

  return (
    <div role="group" aria-label={t.common.language} aria-busy={pending} className={`inline-flex shrink-0 rounded-full bg-surface-2 p-0.5 text-xs font-semibold ${className}`}>
      {LOCALES.map((l) => (
        <button
          key={l}
          type="button"
          lang={l}
          title={LOCALE_NAMES[l]}
          aria-pressed={l === locale}
          onClick={() => {
            if (l === locale) return;
            saveLocale(l);
            startTransition(() => router.refresh());
          }}
          className={`rounded-full px-2.5 py-1 transition-colors ${l === locale ? "bg-fg text-bg" : "text-muted hover:text-fg"}`}
        >
          <span aria-hidden="true">{l.toUpperCase()}</span>
          <span className="sr-only">{LOCALE_NAMES[l]}</span>
        </button>
      ))}
    </div>
  );
}
