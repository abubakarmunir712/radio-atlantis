"use client";

import { useRouter } from "next/navigation";
import { useState } from "react";
import { MediaField } from "@/components/admin/media/media-picker";
import { useToast } from "@/components/admin/toast";
import { Field } from "@/components/admin/ui";
import { fmt } from "@/i18n/dictionary";
import { useT } from "@/i18n/client";
import { api, fieldErrors } from "@/lib/client/api";
import { Select } from "@/components/ui/select";
import { FONT_KEYS, FONT_LABELS } from "@/lib/fonts-list";
import { fontStack } from "@/lib/fonts";
import { SOCIAL_KEYS, type Settings } from "@/lib/settings-shared";

export function SettingsForm({ initial, envStreamUrl }: { initial: Settings; envStreamUrl: string }) {
  const t = useT();
  const router = useRouter();
  const toast = useToast();
  const [s, setS] = useState<Settings>(initial);
  const [errors, setErrors] = useState<Record<string, string>>({});
  const [busy, setBusy] = useState(false);

  const set = <K extends keyof Settings>(k: K, v: Settings[K]) => setS((prev) => ({ ...prev, [k]: v }));

  const st = t.admin.settings;
  const text = (k: keyof Settings, label: string, opts: { hint?: string; type?: string; textarea?: boolean; max?: number; rows?: number } = {}) => (
    <Field id={`s-${k}`} label={label} hint={opts.hint} error={errors[k]}>
      {opts.textarea ? (
        <textarea id={`s-${k}`} rows={opts.rows ?? 3} maxLength={opts.max} value={String(s[k] ?? "")} onChange={(e) => set(k, e.target.value as never)} className="input" />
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
                  <input type="color" aria-label={t.admin.settings[k]} value={s[k]} onChange={(e) => set(k, e.target.value)} className="h-10 w-12 cursor-pointer rounded-full border border-border bg-bg" />
                  <input id={`s-${k}`} value={s[k]} onChange={(e) => set(k, e.target.value)} pattern="#[0-9a-fA-F]{6}" className="input font-mono" />
                </div>
              </Field>
            ))}
          </div>
          <div className="grid gap-4 sm:grid-cols-2">
            {(["fontHeading", "fontBody"] as const).map((k) => (
              <Field key={k} id={`s-${k}`} label={t.admin.settings[k]}>
                <Select
                  id={`s-${k}`}
                  value={s[k]}
                  onChange={(v) => set(k, v)}
                  options={FONT_KEYS.map((f) => ({ value: f, label: FONT_LABELS[f], style: { fontFamily: fontStack(f) } }))}
                  className="w-full"
                />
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
          {text("slogan", st.slogan, { max: 120, hint: st.sloganHint })}
          {text("heroTitle", t.admin.settings.heroTitle, { max: 120 })}
          {text("heroText", t.admin.settings.heroText, { textarea: true, max: 400 })}
        </>,
      )}

      {section(
        st.dutch,
        <>
          <p className="-mt-2 text-sm text-muted">{st.dutchHint}</p>
          <div className="grid gap-4 sm:grid-cols-2">
            {text("taglineNl", st.tagline, { max: 160 })}
            {text("heroTitleNl", st.heroTitle, { max: 120 })}
          </div>
          {text("heroTextNl", st.heroText, { textarea: true, max: 400 })}
          {text("footerTextNl", st.footerText, { textarea: true, max: 500 })}
        </>,
      )}

      {section(
        st.listeners,
        <>
          <Field id="s-listenerMode" label={st.listenerMode}>
            <Select
              id="s-listenerMode"
              value={s.listenerMode}
              onChange={(v) => set("listenerMode", v)}
              options={[
                { value: "real", label: st.listenerReal },
                { value: "range", label: st.listenerRange },
              ]}
              className="w-full"
            />
          </Field>
          {s.listenerMode === "range" && (
            <div className="grid gap-4 sm:grid-cols-2">
              {(["listenerMin", "listenerMax"] as const).map((k) => (
                <Field key={k} id={`s-${k}`} label={st[k]} error={errors[k]} hint={k === "listenerMax" ? st.listenerRangeHint : undefined}>
                  <input
                    id={`s-${k}`}
                    type="number"
                    min={0}
                    max={100000}
                    value={s[k]}
                    onChange={(e) => set(k, Math.max(0, Math.floor(Number(e.target.value) || 0)))}
                    className="input"
                  />
                </Field>
              ))}
            </div>
          )}
        </>,
      )}

      {section(
        st.ticker,
        <>
          <Field id="s-tickerMode" label={st.tickerMode}>
            <Select
              id="s-tickerMode"
              value={s.tickerMode}
              onChange={(v) => set("tickerMode", v)}
              options={[
                { value: "tracks", label: st.tickerTracks },
                { value: "custom", label: st.tickerCustom },
                { value: "both", label: st.tickerBoth },
              ]}
              className="w-full"
            />
          </Field>
          {s.tickerMode !== "tracks" && text("tickerText", st.tickerText, { textarea: true, rows: 5, max: 1000, hint: st.tickerTextHint })}
          {text("hideArtists", st.hideArtists, { textarea: true, rows: 3, max: 1000, hint: st.hideArtistsHint })}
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
