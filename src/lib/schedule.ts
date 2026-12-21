// Pure schedule helpers (no DB) usable on server and client.
// Days are 0 = Monday … 6 = Sunday; times are "HH:MM" in the station time zone.

export type ShowLike = { id: number; day: number; startTime: string; endTime: string; name: string };

export const TIME_RE = /^([01]\d|2[0-3]):[0-5]\d$/;

export function toMinutes(hhmm: string): number {
  const [h, m] = hhmm.split(":").map(Number);
  return h * 60 + m;
}

/** Week-relative [start, end) in minutes; overnight shows extend past the day. */
export function span(s: Pick<ShowLike, "day" | "startTime" | "endTime">): [number, number] {
  const start = s.day * 1440 + toMinutes(s.startTime);
  let end = s.day * 1440 + toMinutes(s.endTime);
  if (end <= start) end += 1440;
  return [start, end];
}

/** Current day (0=Mon) and minute-of-day in a time zone. */
export function nowInZone(timeZone: string, at = new Date()): { day: number; minutes: number } {
  const parts = new Intl.DateTimeFormat("en-US", {
    timeZone,
    weekday: "short",
    hour: "2-digit",
    minute: "2-digit",
    hourCycle: "h23",
  }).formatToParts(at);
  const get = (t: string) => parts.find((p) => p.type === t)?.value ?? "";
  const day = ["Mon", "Tue", "Wed", "Thu", "Fri", "Sat", "Sun"].indexOf(get("weekday"));
  return { day: Math.max(0, day), minutes: Number(get("hour")) * 60 + Number(get("minute")) };
}

const WEEK = 7 * 1440;

function contains([start, end]: [number, number], t: number): boolean {
  // Handle a show that wraps from Sunday night into Monday.
  return (t >= start && t < end) || (t + WEEK >= start && t + WEEK < end);
}

export function currentShow<T extends ShowLike>(shows: T[], now: { day: number; minutes: number }): T | null {
  const t = now.day * 1440 + now.minutes;
  return shows.find((s) => contains(span(s), t)) ?? null;
}

export function nextShow<T extends ShowLike>(shows: T[], now: { day: number; minutes: number }): T | null {
  const t = now.day * 1440 + now.minutes;
  let best: T | null = null;
  let bestDelta = Infinity;
  for (const s of shows) {
    const [start] = span(s);
    const delta = (start - t + WEEK) % WEEK;
    if (delta > 0 && delta < bestDelta) {
      best = s;
      bestDelta = delta;
    }
  }
  return best;
}

/** Shows that overlap the given one (for admin warnings). */
export function overlaps<T extends ShowLike>(shows: T[], s: Pick<ShowLike, "day" | "startTime" | "endTime"> & { id?: number }): T[] {
  const [a0, a1] = span(s);
  return shows.filter((o) => {
    if (o.id === s.id) return false;
    const [b0, b1] = span(o);
    for (const shift of [-WEEK, 0, WEEK]) if (a0 < b1 + shift && b0 + shift < a1) return true;
    return false;
  });
}

/** Calendar date ("YYYY-MM-DD") of an instant in a time zone. */
export function dateInZone(timeZone: string, at = new Date()): string {
  return new Intl.DateTimeFormat("en-CA", { timeZone, year: "numeric", month: "2-digit", day: "2-digit" }).format(at);
}

/** The instant a calendar date ("YYYY-MM-DD") starts in a time zone. */
export function startOfDayInZone(date: string, timeZone: string): Date {
  const [y, m, d] = date.split("-").map(Number);
  const guess = Date.UTC(y, m - 1, d);
  // Offset of the zone at a given instant, in ms (positive east of UTC).
  const offset = (at: number) => {
    const p = new Intl.DateTimeFormat("en-US", { timeZone, hourCycle: "h23", year: "numeric", month: "numeric", day: "numeric", hour: "numeric", minute: "numeric", second: "numeric" }).formatToParts(at);
    const n = (t: string) => Number(p.find((x) => x.type === t)?.value);
    return Date.UTC(n("year"), n("month") - 1, n("day"), n("hour"), n("minute"), n("second")) - at;
  };
  // Twice, so a DST change between the guess and the result is accounted for.
  const first = guess - offset(guess);
  return new Date(guess - offset(first));
}

/** Shifts a calendar date ("YYYY-MM-DD") by whole days. */
export function addDays(date: string, days: number): string {
  const [y, m, d] = date.split("-").map(Number);
  return new Date(Date.UTC(y, m - 1, d + days)).toISOString().slice(0, 10);
}
