"use client";

import Link from "next/link";
import { useRouter } from "next/navigation";
import { useState } from "react";
import { fmt, t } from "@/i18n/dictionary";
import { PRESETS, PRESET_KEYS, PREVIEW_COOKIE, type PresetKey } from "@/lib/presets";

function setPreviewCookie(key: PresetKey | null) {
  document.cookie = key
    ? `${PREVIEW_COOKIE}=${key}; Path=/; Max-Age=${60 * 60 * 24 * 30}; SameSite=Lax`
    : `${PREVIEW_COOKIE}=; Path=/; Max-Age=0; SameSite=Lax`;
}

/**
 * Floating panel to preview the design presets (admins, or anyone with a
 * ?design= preview link). The choice is a
 * cookie in this browser only; visitors keep seeing the preset set in Settings.
 */
export function DesignSwitcher({ active, siteDefault, admin }: { active: PresetKey; siteDefault: PresetKey; admin: boolean }) {
  const router = useRouter();
  const [open, setOpen] = useState(false);
  const d = t.designSwitcher;

  function pick(key: PresetKey) {
    // Admins fall back to the live design; link previewers keep the cookie so the switcher stays.
    setPreviewCookie(admin && key === siteDefault ? null : key);
    router.refresh();
  }

  return (
    <div className="fixed bottom-[calc(var(--player-h)+0.75rem)] left-3 z-[60] font-sans text-sm">
      {open ? (
        <div role="dialog" aria-label={d.title} className="w-72 rounded-xl border border-line bg-card p-3 text-fg shadow-(--shadow-lg) backdrop-blur-md">
          <div className="mb-2 flex items-center justify-between">
            <p className="kicker">{d.title}</p>
            <button type="button" className="kicker text-muted hover:text-fg" onClick={() => setOpen(false)}>
              {t.common.close}
            </button>
          </div>
          <ul className="space-y-1.5">
            {PRESET_KEYS.map((k) => (
              <li key={k}>
                <button
                  type="button"
                  onClick={() => pick(k)}
                  aria-pressed={k === active}
                  className={`flex w-full items-center gap-3 rounded-lg border p-2 text-left transition ${k === active ? "border-brand bg-brand/15" : "border-line-soft hover:border-line"}`}
                >
                  <span className="flex shrink-0 overflow-hidden rounded-md border border-line-soft" aria-hidden="true">
                    <span className="size-5" style={{ background: PRESETS[k].colors.background }} />
                    <span className="size-5" style={{ background: PRESETS[k].panel }} />
                    <span className="size-5" style={{ background: PRESETS[k].colors.primary }} />
                    <span className="size-5" style={{ background: PRESETS[k].colors.accent }} />
                  </span>
                  <span className="min-w-0">
                    <span className="block font-semibold">
                      {PRESETS[k].label}
                      {k === siteDefault && <span className="ml-1.5 text-xs font-normal text-muted">({d.live})</span>}
                    </span>
                    <span className="block truncate text-xs text-muted">{PRESETS[k].description}</span>
                  </span>
                </button>
              </li>
            ))}
          </ul>
          <p className="mt-2 text-xs text-muted">
            {active === siteDefault ? d.hintLive : fmt(d.hintPreview, { name: PRESETS[active].label })}{" "}
            {admin && (
              <Link href="/admin/settings#design" className="font-semibold text-brand-ink underline">
                {d.apply}
              </Link>
            )}
          </p>
        </div>
      ) : (
        <button
          type="button"
          onClick={() => setOpen(true)}
          className="kicker flex items-center gap-2 rounded-full border border-line bg-card px-3 py-2 text-fg shadow-(--shadow-sm) backdrop-blur-md hover:border-brand"
        >
          <span className="size-2.5 rounded-full bg-brand" aria-hidden="true" />
          {d.button}: {PRESETS[active].label}
        </button>
      )}
    </div>
  );
}
