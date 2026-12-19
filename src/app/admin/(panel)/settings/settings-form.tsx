"use client";

import { useRouter } from "next/navigation";
import { useState } from "react";
import { MediaField } from "@/components/admin/media/media-picker";
import { useToast } from "@/components/admin/toast";
import { Field } from "@/components/admin/ui";
import { fmt, t } from "@/i18n/dictionary";
import { api, fieldErrors } from "@/lib/client/api";
import { FONT_KEYS, FONT_LABELS } from "@/lib/fonts-list";
import { PRESETS, PRESET_KEYS } from "@/lib/presets";
import { SOCIAL_KEYS, type Settings } from "@/lib/settings-shared";

export function SettingsForm({ initial, envStreamUrl }: { initial: Settings; envStreamUrl: string }) {
  const router = useRouter();
  const toast = useToast();
  const [s, setS] = useState<Settings>(initial);
  const [errors, setErrors] = useState<Record<string, string>>({});
  const [busy, setBusy] = useState(false);

  const set = <K extends keyof Settings>(k: K, v: Settings[K]) => setS((prev) => ({ ...prev, [k]: v }));

  const text = (k: keyof Settings, label: string, opts: { hint?: string; type?: string; textarea?: boolean; max?: number } = {}) => (
    <Field id={`s-${k}`} label={label} hint={opts.hint} error={errors[k]}>
      {opts.textarea ? (
        <textarea id={`s-${k}`} rows={3} maxLength={opts.max} value={String(s[k] ?? "")} onChange={(e) => set(k, e.target.value as never)} className="input" />
      ) : (
        <input id={`s-${k}`} type={opts.type ?? "text"} maxLength={opts.max} value={String(s[k] ?? "")} onChange={(e) => set(k, e.target.value as never)} className="input" />
      )}
    </Field>
  );

  async function onSubmit(e: React.FormEvent) {
    e.preventDefault();
    setBusy(true);
    setErrors({});
    try {
      const saved = await api<Settings>("/api/admin/settings", { method: "PUT", body: s });
      setS(saved);
      toast(t.admin.settings.saved);
      router.refresh();
    } catch (err) {
      setErrors(fieldErrors(err));
      toast((err as Error).message, "error");
    } finally {
      setBusy(false);
    }
  }

  const section = (title: string, children: React.ReactNode) => (
    <section className="card space-y-4 p-5 sm:p-6">
      <h2 className="text-lg font-semibold">{title}</h2>
      {children}
    </section>
  );

  return (
    <form onSubmit={onSubmit} className="max-w-3xl space-y-6">
      {section(
        t.admin.settings.general,
        <div className="grid gap-4 sm:grid-cols-2">
          {text("stationName", t.admin.settings.stationName, { max: 80 })}
          {text("tagline", t.admin.settings.tagline, { max: 160 })}
          {text("timezone", t.admin.settings.timezone, { hint: t.admin.settings.timezoneHint })}
        </div>,
      )}

      <section id="design" className="card scroll-mt-6 space-y-4 p-5 sm:p-6">
        <h2 className="text-lg font-semibold">{t.admin.settings.design}</h2>
        <fieldset>
          <legend className="label">{t.admin.settings.preset}</legend>
          <div className="grid gap-3 sm:grid-cols-3">
            {PRESET_KEYS.map((k) => {
              const p = PRESETS[k];
              const selected = s.designPreset === k;
              return (
                <label
                  key={k}
                  className={`cursor-pointer rounded-xl border-(length:--bw) p-3 transition ${selected ? "border-brand shadow-(--shadow-sm)" : "border-line-soft hover:border-line"}`}
                >
                  <input
                    type="radio"
                    name="designPreset"
                    value={k}
                    checked={selected}
                    onChange={() =>
                      setS((prev) => ({
                        ...prev,
                        designPreset: k,
                        colorPrimary: p.colors.primary,
                        colorAccent: p.colors.accent,
                        colorBackground: p.colors.background,
                        colorInk: p.colors.ink,
                        fontHeading: p.fonts.heading,
                        fontBody: p.fonts.body,
                      }))
                    }
                    className="sr-only"
                  />
                  <span className="mb-2 flex h-12 overflow-hidden rounded-md border border-line-soft" aria-hidden="true">
                    <span className="flex-[3]" style={{ background: p.colors.background }} />
                    <span className="flex-[2]" style={{ background: p.panel }} />
                    <span className="flex-1" style={{ background: p.colors.primary }} />
                    <span className="flex-1" style={{ background: p.colors.accent }} />
                  </span>
                  <span className="block font-semibold">{p.label}</span>
                  <span className="block text-xs text-muted">{p.description}</span>
                </label>
              );
            })}
          </div>
          <p className="hint">{t.admin.settings.presetHint}</p>
          <p className="hint">{t.admin.settings.previewTip}</p>
        </fieldset>
      </section>

      {section(
        t.admin.settings.branding,
        <>
          <div className="grid gap-4 sm:grid-cols-2">
            <Field id="s-logo" label={t.admin.settings.logo}>
              <MediaField id="s-logo" aspect="aspect-[3/1]" value={s.logoUrl ? { url: s.logoUrl } : null} onChange={(m) => set("logoUrl", m?.url ?? "")} />
            </Field>
            <Field id="s-favicon" label={t.admin.settings.favicon} hint={t.admin.settings.faviconHint}>
              <MediaField id="s-favicon" aspect="aspect-square" value={s.faviconUrl ? { url: s.faviconUrl } : null} onChange={(m) => set("faviconUrl", m?.thumbUrl ?? "")} />
            </Field>
          </div>
          <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-4">
            {(["colorPrimary", "colorAccent", "colorBackground", "colorInk"] as const).map((k) => (
              <Field key={k} id={`s-${k}`} label={t.admin.settings[k]} error={errors[k]}>
                <div className="flex gap-2">
                  <input type="color" aria-label={t.admin.settings[k]} value={s[k]} onChange={(e) => set(k, e.target.value)} className="h-10 w-12 cursor-pointer rounded border border-border bg-bg" />
                  <input id={`s-${k}`} value={s[k]} onChange={(e) => set(k, e.target.value)} pattern="#[0-9a-fA-F]{6}" className="input font-mono" />
                </div>
              </Field>
            ))}
          </div>
          <div className="grid gap-4 sm:grid-cols-2">
            {(["fontHeading", "fontBody"] as const).map((k) => (
              <Field key={k} id={`s-${k}`} label={t.admin.settings[k]}>
                <select id={`s-${k}`} value={s[k]} onChange={(e) => set(k, e.target.value as Settings[typeof k])} className="input">
                  {FONT_KEYS.map((f) => (
                    <option key={f} value={f}>
                      {FONT_LABELS[f]}
                    </option>
                  ))}
                </select>
              </Field>
            ))}
          </div>
        </>,
      )}

      {section(
        t.admin.settings.stream,
        text("streamUrl", t.admin.settings.streamUrl, {
          type: "url",
          hint: fmt(t.admin.settings.streamUrlHint, { env: envStreamUrl || "—" }),
        }),
      )}

      {section(
        t.admin.settings.homepage,
        <>
          {text("heroTitle", t.admin.settings.heroTitle, { max: 120 })}
          {text("heroText", t.admin.settings.heroText, { textarea: true, max: 400 })}
        </>,
      )}

      {section(
        t.admin.settings.social,
        <div className="grid gap-4 sm:grid-cols-2">
          {SOCIAL_KEYS.map((k) => (
            <Field key={k} id={`s-social-${k}`} label={t.socials[k]}>
              <input
                id={`s-social-${k}`}
                type="url"
                placeholder="https://"
                value={s.socials[k] ?? ""}
                onChange={(e) => set("socials", { ...s.socials, [k]: e.target.value })}
                className="input"
              />
            </Field>
          ))}
        </div>,
      )}

      {section(
        t.admin.settings.contact,
        <>
          {text("contactEmail", t.admin.settings.contactEmail, { type: "email" })}
          {text("footerText", t.admin.settings.footerText, { textarea: true, max: 500 })}
        </>,
      )}

      <div className="sticky bottom-4 flex justify-end">
        <button className="btn-primary shadow-lg" disabled={busy}>
          {busy ? t.common.saving : t.common.save}
        </button>
      </div>
    </form>
  );
}
