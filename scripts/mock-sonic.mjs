#!/usr/bin/env node
// Development stand-in for SonicPanel's now-playing JSON.
//   node scripts/mock-sonic.mjs            -> http://localhost:9393/
// Set SONIC_INFO_URL=http://localhost:9393/ in .env.local.
// The track changes every 20s and a live DJ takes over every other minute.
import http from "node:http";

const PORT = Number(process.env.PORT ?? 9393);
const songs = [
  "Daft Punk - Digital Love",
  "Massive Attack - Teardrop",
  "Röyksopp - Eple",
  "Bonobo - Kerala",
  "Moderat - A New Error",
  "Tycho - Awake",
  "Khruangbin - Time (You and I)",
  "Floating Points - Silhouettes (I, II & III)",
  "Caribou - Can't Do Without You",
  "Jamie xx - Gosh",
];

http
  .createServer((req, res) => {
    const now = Date.now();
    const idx = Math.floor(now / 20_000);
    const live = Math.floor(now / 60_000) % 2 === 1;
    const history = Array.from({ length: 20 }, (_, i) => `${i + 1}.) ${songs[(idx - i + songs.length * 100) % songs.length]}<br>`);
    res.writeHead(200, { "Content-Type": "application/json", "Access-Control-Allow-Origin": "*" });
    res.end(
      JSON.stringify({
        history,
        title: songs[idx % songs.length].replace("&", "&amp;"),
        art: `https://picsum.photos/seed/${idx % songs.length}/400/400`,
        ulistener: String(10 + (idx % 7)),
        listeners: String(14 + (idx % 9)),
        bitrate: "320",
        djusername: live ? "DJ Nova" : "No DJ",
        djprofile: live ? "https://picsum.photos/seed/djnova/200/200" : "https://example.com/nodj.png",
      }),
    );
  })
  .listen(PORT, () => console.log(`mock SonicPanel on http://localhost:${PORT}/`));
