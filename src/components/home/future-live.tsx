"use client";

import { useEffect, useState } from "react";
import { fmt, t } from "@/i18n/dictionary";
import type { NowPlayingPayload } from "@/lib/now-playing";
import { AlbumArt } from "@/components/player/album-art";
import { artOf, useNowPlaying } from "@/components/player/now-playing-context";
import { usePlayer } from "@/components/player/player-context";

const f = t.future;
const r2 = (n: number) => Math.round(n * 100) / 100;

/** Angled "TRANSMIT" control that toggles the stream. */
export function TransmitButton() {
  const { status, toggle, hasStream, attempt } = usePlayer();
  const on = status === "playing" || status === "loading" || status === "retrying";
  const sub =
    status === "playing" ? t.player.live : status === "loading" ? t.player.loading : status === "retrying" ? fmt(t.player.retrying, { n: attempt }) : status === "error" ? t.player.error : t.player.tapToPlay;
  return (
    <div className="flex flex-wrap items-center gap-4">
      <button type="button" onClick={toggle} disabled={!hasStream} aria-pressed={on} className="fx-cut fx-transmit group relative px-7 py-4">
        <span className="relative z-10 flex items-center gap-3 font-heading text-lg tracking-[0.2em] uppercase">
          <span className={`size-2.5 rounded-full ${on ? "animate-pulse bg-accent" : "bg-brand-contrast"}`} aria-hidden="true" />
          {on ? f.stop : f.transmit}
        </span>
      </button>
      <p className="fx-mono text-xs text-muted" aria-live="polite">
        &gt; {sub}
        <span className="fx-cursor" aria-hidden="true" />
      </p>
    </div>
  );
}

/** Rotating HUD rings around the current cover; a radar sweep runs while playing. */
export function SignalCore({ initial }: { initial?: NowPlayingPayload | null }) {
  const { data } = useNowPlaying(initial);
  const { status } = usePlayer();
  const playing = status === "playing";
  const track = data?.track;
  return (
    <div className={`fx-core relative mx-auto aspect-square w-full max-w-[30rem] ${playing ? "is-playing" : ""}`}>
      <svg viewBox="0 0 400 400" className="absolute inset-0 size-full text-brand" aria-hidden="true" fill="none" stroke="currentColor">
        <circle cx="200" cy="200" r="194" strokeOpacity=".25" />
        <g className="fx-spin-slow" style={{ transformOrigin: "200px 200px" }}>
          <circle cx="200" cy="200" r="180" strokeWidth="2" strokeDasharray="2 10" />
          {Array.from({ length: 72 }, (_, i) => {
            const a = (i / 72) * Math.PI * 2;
            const r1 = i % 6 === 0 ? 158 : 166;
            // Rounded so server and browser produce identical markup (trig results can differ in the last digits).
            return <line key={i} x1={r2(200 + Math.cos(a) * r1)} y1={r2(200 + Math.sin(a) * r1)} x2={r2(200 + Math.cos(a) * 172)} y2={r2(200 + Math.sin(a) * 172)} strokeOpacity={i % 6 === 0 ? 0.9 : 0.4} />;
          })}
        </g>
        <g className="fx-spin-rev" style={{ transformOrigin: "200px 200px" }}>
          <circle cx="200" cy="200" r="146" strokeWidth="3" strokeDasharray="60 24 8 24" strokeOpacity=".8" />
        </g>
        <circle cx="200" cy="200" r="128" strokeOpacity=".35" />
        <path d="M200 2v26M200 372v26M2 200h26M372 200h26" strokeWidth="2" />
      </svg>
      {/* Radar sweep */}
      <div className="fx-sweep absolute inset-[8%] rounded-full" aria-hidden="true" />
      <div className="absolute inset-[24%] overflow-hidden rounded-full border border-brand shadow-[0_0_40px_color-mix(in_oklab,var(--brand)_45%,transparent)]">
        <AlbumArt src={artOf(data)} alt={track ? fmt(t.nowPlaying.albumArt, { title: track.text }) : ""} size={240} fill priority />
        <div className="fx-scan pointer-events-none absolute inset-0" aria-hidden="true" />
      </div>
      <span className="fx-mono absolute top-[4%] left-[2%] text-[10px] text-brand" aria-hidden="true">
        {f.signalCore.toUpperCase()}
      </span>
      <span className="fx-mono absolute right-[2%] bottom-[4%] text-[10px] text-brand" aria-hidden="true">
        {data?.bitrate ? `${data.bitrate}KBPS` : "--"}
      </span>
    </div>
  );
}

/** Live clock in the station's timezone (rendered after mount to avoid hydration mismatch). */
export function LocalClock({ timeZone }: { timeZone: string }) {
  const [now, setNow] = useState<string | null>(null);
  useEffect(() => {
    const fmtTime = new Intl.DateTimeFormat("en-GB", { timeZone, hour: "2-digit", minute: "2-digit", second: "2-digit" });
    const tick = () => setNow(fmtTime.format(new Date()));
    tick();
    const id = setInterval(tick, 1000);
    return () => clearInterval(id);
  }, [timeZone]);
  return <span className="tabular-nums">{now ?? "--:--:--"}</span>;
}

function Readout({ label, value, level }: { label: string; value: string; level: number }) {
  return (
    <div className="fx-panel fx-cut p-4">
      <p className="kicker text-muted">{label}</p>
      <p className="mt-1 font-heading text-2xl tracking-wider text-fg">{value}</p>
      <div className="mt-3 flex gap-1" aria-hidden="true">
        {Array.from({ length: 12 }, (_, i) => (
          <span key={i} className={`h-1.5 flex-1 ${i < level ? "bg-brand shadow-[0_0_6px_var(--brand)]" : "bg-brand/15"}`} />
        ))}
      </div>
    </div>
  );
}

/** Telemetry readouts: listeners, bitrate, source, status. */
export function Telemetry({ initial }: { initial?: NowPlayingPayload | null }) {
  const { data } = useNowPlaying(initial);
  const ok = !!data?.ok;
  return (
    <div className="grid grid-cols-2 gap-3 lg:grid-cols-4">
      <Readout label={t.nowPlaying.listenersLabel} value={ok ? String(data!.listeners).padStart(3, "0") : "---"} level={ok ? Math.min(12, 1 + data!.listeners) : 0} />
      <Readout label={t.nowPlaying.bitrateLabel} value={data?.bitrate ? `${data.bitrate}K` : "---"} level={data?.bitrate ? Math.round((data.bitrate / 320) * 12) : 0} />
      <Readout label={f.source} value={data?.dj.live ? f.liveDj : t.nowPlaying.autoDj} level={data?.dj.live ? 12 : 6} />
      <Readout label={f.status} value={ok ? f.online : f.offline} level={ok ? 12 : 1} />
    </div>
  );
}

/** Big "now transmitting" readout. */
export function TrackReadout({ initial }: { initial?: NowPlayingPayload | null }) {
  const { data } = useNowPlaying(initial);
  return (
    <div className="fx-panel fx-cut relative p-6 sm:p-8">
      <p className="kicker text-brand-ink">◉ {f.nowTransmitting}</p>
      <p className="mt-3 font-heading text-[clamp(1.75rem,4vw,3rem)] leading-tight tracking-wide break-words text-fg">{data?.track?.title ?? "—"}</p>
      <p className="fx-mono mt-2 text-sm text-muted">{"// "}{data?.track?.artist || (data?.dj.live ? data.dj.name : t.nowPlaying.autoDjLong)}</p>
    </div>
  );
}

/** Track history as a terminal log. */
export function TerminalLog({ initial }: { initial?: NowPlayingPayload | null }) {
  const { data } = useNowPlaying(initial);
  const items = data?.history ?? [];
  return (
    <section aria-labelledby="log-heading" className="fx-panel fx-cut min-w-0 overflow-hidden">
      <div className="flex items-center gap-2 border-b border-line px-4 py-2.5">
        <span className="size-2.5 rounded-full bg-accent" aria-hidden="true" />
        <span className="size-2.5 rounded-full bg-brand/60" aria-hidden="true" />
        <span className="size-2.5 rounded-full bg-brand/30" aria-hidden="true" />
        <h2 id="log-heading" className="fx-mono ml-2 text-xs text-muted">
          {f.log}
        </h2>
      </div>
      <ol className="scroll-brand fx-mono max-h-[30rem] overflow-y-auto p-4 text-[13px] leading-7">
        {items.length === 0 && <li className="text-muted">&gt; {t.nowPlaying.historyEmpty}</li>}
        {items.map((tr, i) => (
          <li key={`${i}-${tr.text}`} className="flex min-w-0 gap-3">
            <span className={i === 0 ? "text-brand" : "text-muted"}>[{String(i + 1).padStart(2, "0")}]</span>
            <span className={`truncate ${i === 0 ? "text-fg" : "text-fg/80"}`}>
              {i === 0 ? "▸ " : ""}
              {tr.title}
              {tr.artist && <span className="text-muted">{` // ${tr.artist}`}</span>}
            </span>
          </li>
        ))}
        <li aria-hidden="true">
          <span className="text-brand">&gt;</span>
          <span className="fx-cursor" />
        </li>
      </ol>
    </section>
  );
}

/** HUD status line (system + uplink), live from the now-playing feed. */
export function HudStatus({ initial }: { initial?: NowPlayingPayload | null }) {
  const { data } = useNowPlaying(initial);
  return (
    <>
      <span>▸ {data?.ok ? f.system : f.systemDown}</span>
      <span>
        ▸ {f.uplink} {data?.bitrate ? `${data.bitrate}KBPS` : "--"}
      </span>
    </>
  );
}
