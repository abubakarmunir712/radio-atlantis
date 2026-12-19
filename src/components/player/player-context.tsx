"use client";

import { createContext, useCallback, useContext, useEffect, useMemo, useRef, useState } from "react";
import { artOf, useNowPlaying } from "./now-playing-context";

export type PlayerStatus = "idle" | "loading" | "playing" | "retrying" | "error";

type PlayerApi = {
  status: PlayerStatus;
  attempt: number;
  volume: number;
  muted: boolean;
  hasStream: boolean;
  play: () => void;
  stop: () => void;
  toggle: () => void;
  setVolume: (v: number) => void;
  toggleMute: () => void;
};

const Ctx = createContext<PlayerApi | null>(null);

const MAX_RETRIES = 8;
const STALL_TIMEOUT_MS = 12_000;
const VOLUME_KEY = "radio:volume";

function bust(url: string): string {
  return `${url}${url.includes("?") ? "&" : "?"}_=${Date.now()}`;
}

function readVolume(): number {
  try {
    const v = Number(localStorage.getItem(VOLUME_KEY));
    return Number.isFinite(v) && v > 0 && v <= 1 ? v : 0.8;
  } catch {
    return 0.8;
  }
}

export function PlayerProvider({
  children,
  streamUrl,
  stationName,
  artwork,
}: {
  children: React.ReactNode;
  streamUrl: string;
  stationName: string;
  artwork: string;
}) {
  const audioRef = useRef<HTMLAudioElement>(null);
  const wantPlay = useRef(false);
  const attemptRef = useRef(0);
  const retryTimer = useRef<ReturnType<typeof setTimeout> | null>(null);
  const lastProgress = useRef({ time: 0, at: 0 });
  // Lets `start` (defined before `fail`) call the latest `fail`.
  const failRef = useRef<() => void>(() => {});
  const [status, setStatus] = useState<PlayerStatus>("idle");
  const [attempt, setAttempt] = useState(0);
  const [volume, setVolumeState] = useState(0.8);
  const [muted, setMuted] = useState(false);
  const { data } = useNowPlaying();

  const clearRetry = () => {
    if (retryTimer.current) clearTimeout(retryTimer.current);
    retryTimer.current = null;
  };

  const teardown = useCallback(() => {
    const a = audioRef.current;
    if (!a) return;
    a.pause();
    // Drop the connection entirely; a live stream can't be resumed anyway.
    a.removeAttribute("src");
    a.load();
  }, []);

  const start = useCallback(() => {
    const a = audioRef.current;
    if (!a || !streamUrl) return;
    clearRetry();
    setStatus(attemptRef.current > 0 ? "retrying" : "loading");
    a.src = bust(streamUrl);
    a.load();
    lastProgress.current = { time: 0, at: Date.now() };
    a.play().catch((err: DOMException) => {
      if (err.name === "AbortError") return; // superseded by a newer load()
      if (err.name === "NotAllowedError") {
        wantPlay.current = false;
        setStatus("idle");
        return;
      }
      failRef.current();
    });
  }, [streamUrl]);

  const fail = useCallback(() => {
    if (!wantPlay.current) return;
    attemptRef.current += 1;
    setAttempt(attemptRef.current);
    if (attemptRef.current > MAX_RETRIES) {
      wantPlay.current = false;
      teardown();
      setStatus("error");
      return;
    }
    setStatus("retrying");
    clearRetry();
    const delay = Math.min(1000 * 2 ** (attemptRef.current - 1), 15_000);
    retryTimer.current = setTimeout(start, delay);
  }, [start, teardown]);

  useEffect(() => {
    failRef.current = fail;
  }, [fail]);

  const play = useCallback(() => {
    if (!streamUrl) return;
    wantPlay.current = true;
    attemptRef.current = 0;
    setAttempt(0);
    start();
  }, [start, streamUrl]);

  const stop = useCallback(() => {
    wantPlay.current = false;
    clearRetry();
    teardown();
    setStatus("idle");
  }, [teardown]);

  const toggle = useCallback(() => {
    if (wantPlay.current) stop();
    else play();
  }, [play, stop]);

  const setVolume = useCallback((v: number) => {
    const vol = Math.min(1, Math.max(0, v));
    setVolumeState(vol);
    setMuted(vol === 0);
    try {
      localStorage.setItem(VOLUME_KEY, String(vol || 0.8));
    } catch {}
  }, []);

  const toggleMute = useCallback(() => setMuted((m) => !m), []);

  // Restore saved volume after hydration (localStorage isn't available during SSR).
  // eslint-disable-next-line react-hooks/set-state-in-effect -- one-time sync from browser storage
  useEffect(() => setVolumeState(readVolume()), []);

  useEffect(() => {
    const a = audioRef.current;
    if (!a) return;
    a.volume = volume;
    a.muted = muted;
  }, [volume, muted]);

  // Audio element events.
  useEffect(() => {
    const a = audioRef.current;
    if (!a) return;
    const onPlaying = () => {
      attemptRef.current = 0;
      setAttempt(0);
      setStatus("playing");
    };
    const onWaiting = () => wantPlay.current && setStatus((s) => (s === "playing" ? "loading" : s));
    const onError = () => {
      if (a.getAttribute("src")) failRef.current();
    };
    const onEnded = () => failRef.current(); // live streams shouldn't end
    const onTime = () => (lastProgress.current = { time: a.currentTime, at: Date.now() });
    a.addEventListener("playing", onPlaying);
    a.addEventListener("waiting", onWaiting);
    a.addEventListener("error", onError);
    a.addEventListener("ended", onEnded);
    a.addEventListener("timeupdate", onTime);
    return () => {
      a.removeEventListener("playing", onPlaying);
      a.removeEventListener("waiting", onWaiting);
      a.removeEventListener("error", onError);
      a.removeEventListener("ended", onEnded);
      a.removeEventListener("timeupdate", onTime);
    };
  }, []);

  // Stall watchdog: if no progress for a while, reconnect.
  useEffect(() => {
    const id = setInterval(() => {
      if (!wantPlay.current || retryTimer.current) return;
      if (Date.now() - lastProgress.current.at > STALL_TIMEOUT_MS) failRef.current();
    }, 3000);
    const onOnline = () => {
      if (wantPlay.current) {
        attemptRef.current = 0;
        start();
      }
    };
    window.addEventListener("online", onOnline);
    return () => {
      clearInterval(id);
      window.removeEventListener("online", onOnline);
    };
  }, [start]);

  // Lock-screen / hardware media controls.
  useEffect(() => {
    if (!("mediaSession" in navigator)) return;
    const ms = navigator.mediaSession;
    ms.setActionHandler("play", play);
    ms.setActionHandler("pause", stop);
    ms.setActionHandler("stop", stop);
    return () => {
      ms.setActionHandler("play", null);
      ms.setActionHandler("pause", null);
      ms.setActionHandler("stop", null);
    };
  }, [play, stop]);

  useEffect(() => {
    if (!("mediaSession" in navigator)) return;
    const art = artOf(data) || artwork;
    navigator.mediaSession.metadata = new MediaMetadata({
      title: data?.track?.title || stationName,
      artist: data?.track?.artist || (data?.dj.live ? data.dj.name : stationName),
      album: stationName,
      artwork: art ? [{ src: new URL(art, location.href).toString(), sizes: "512x512" }] : [],
    });
  }, [data, stationName, artwork]);

  useEffect(() => {
    if (!("mediaSession" in navigator)) return;
    navigator.mediaSession.playbackState = status === "idle" || status === "error" ? "paused" : "playing";
  }, [status]);

  useEffect(() => () => clearRetry(), []);

  const value = useMemo<PlayerApi>(
    () => ({ status, attempt, volume, muted, hasStream: !!streamUrl, play, stop, toggle, setVolume, toggleMute }),
    [status, attempt, volume, muted, streamUrl, play, stop, toggle, setVolume, toggleMute],
  );

  return (
    <Ctx.Provider value={value}>
      {children}
      <audio ref={audioRef} preload="none" hidden />
    </Ctx.Provider>
  );
}

export function usePlayer(): PlayerApi {
  const ctx = useContext(Ctx);
  if (!ctx) throw new Error("usePlayer must be used inside PlayerProvider");
  return ctx;
}
