export type Embed = { provider: "youtube" | "vimeo"; id: string; src: string };

/** Parse a YouTube or Vimeo URL (or embed URL) into a privacy-friendly embed src. */
export function parseEmbedUrl(input: string): Embed | null {
  let u: URL;
  try {
    u = new URL(input.trim());
  } catch {
    return null;
  }
  const host = u.hostname.replace(/^www\.|^m\./, "");
  let yt: string | null = null;
  if (host === "youtu.be") yt = u.pathname.slice(1);
  else if (host === "youtube.com" || host === "youtube-nocookie.com" || host === "music.youtube.com") {
    if (u.pathname === "/watch") yt = u.searchParams.get("v");
    else {
      const m = u.pathname.match(/^\/(?:embed|shorts|live|v)\/([\w-]+)/);
      if (m) yt = m[1];
    }
  }
  if (yt && /^[\w-]{6,20}$/.test(yt)) return { provider: "youtube", id: yt, src: `https://www.youtube-nocookie.com/embed/${yt}` };

  if (host === "vimeo.com" || host === "player.vimeo.com") {
    const m = u.pathname.match(/(?:^|\/)(\d{1,15})(?:\/|$)/);
    if (m) return { provider: "vimeo", id: m[1], src: `https://player.vimeo.com/video/${m[1]}` };
  }
  return null;
}
