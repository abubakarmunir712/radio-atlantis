import type { Settings } from "@/lib/settings-shared";

// Listener count shown to visitors. In "range" mode it's a number that drifts
// a little every half minute between the configured min and max, the same for
// every visitor (kept server-side), instead of the real count.

const STEP_MS = 30_000;

type Walk = { value: number; at: number; min: number; max: number };
const g = globalThis as unknown as { __listenerWalk?: Walk };

const rand = (min: number, max: number) => min + Math.floor(Math.random() * (max - min + 1));

function walk(min: number, max: number, now: number): number {
  let w = g.__listenerWalk;
  if (!w || w.min !== min || w.max !== max) {
    w = g.__listenerWalk = { value: rand(min, max), at: now, min, max };
  }
  // Catch up one step per elapsed interval (capped, e.g. after a quiet night).
  const steps = Math.min(10, Math.floor((now - w.at) / STEP_MS));
  for (let i = 0; i < steps; i++) {
    // Small random step, nudged back towards the middle of the range.
    const mid = (min + max) / 2;
    const pull = w.value > mid ? -0.6 : 0.6;
    w.value = Math.round(Math.min(max, Math.max(min, w.value + rand(-3, 3) + pull * Math.random())));
  }
  if (steps > 0) w.at = now;
  return w.value;
}

export function displayListeners(real: number, s: Pick<Settings, "listenerMode" | "listenerMin" | "listenerMax">, now = Date.now()): number {
  if (s.listenerMode !== "range") return real;
  const min = Math.min(s.listenerMin, s.listenerMax);
  const max = Math.max(s.listenerMin, s.listenerMax);
  return walk(min, max, now);
}
