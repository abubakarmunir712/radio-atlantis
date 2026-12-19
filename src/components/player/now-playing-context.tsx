"use client";

import { createContext, useContext, useEffect, useRef, useState } from "react";
import type { NowPlayingPayload } from "@/lib/now-playing";

const POLL_MS = 10_000;

type State = { data: NowPlayingPayload | null; loading: boolean; failed: boolean };
const Ctx = createContext<State>({ data: null, loading: true, failed: false });

export function NowPlayingProvider({ children }: { children: React.ReactNode }) {
  const [state, setState] = useState<State>({ data: null, loading: true, failed: false });
  const timer = useRef<ReturnType<typeof setTimeout> | null>(null);

  useEffect(() => {
    let cancelled = false;
    let controller: AbortController | null = null;

    async function tick() {
      if (timer.current) clearTimeout(timer.current);
      controller?.abort();
      controller = new AbortController();
      try {
        const res = await fetch("/api/now-playing", { signal: controller.signal, cache: "no-store" });
        if (!res.ok) throw new Error(String(res.status));
        const data = (await res.json()) as NowPlayingPayload;
        if (!cancelled) setState({ data, loading: false, failed: !data.ok });
      } catch (err) {
        if ((err as Error).name === "AbortError") return;
        // Keep showing the last data we had; just flag the failure.
        if (!cancelled) setState((s) => ({ ...s, loading: false, failed: true }));
      }
      if (!cancelled && !document.hidden) timer.current = setTimeout(tick, POLL_MS);
    }

    function onVisibility() {
      if (document.hidden) {
        if (timer.current) clearTimeout(timer.current);
        timer.current = null;
      } else {
        tick();
      }
    }

    tick();
    document.addEventListener("visibilitychange", onVisibility);
    return () => {
      cancelled = true;
      controller?.abort();
      if (timer.current) clearTimeout(timer.current);
      document.removeEventListener("visibilitychange", onVisibility);
    };
  }, []);

  return <Ctx.Provider value={state}>{children}</Ctx.Provider>;
}

/** Now-playing state; `initial` (server-rendered data) is used until the first poll lands. */
export function useNowPlaying(initial?: NowPlayingPayload | null): State {
  const s = useContext(Ctx);
  if (s.data || !initial) return s;
  return { data: initial, loading: false, failed: !initial.ok };
}

export const artOf = (d: NowPlayingPayload | null | undefined) => d?.artLocal ?? d?.art ?? null;
