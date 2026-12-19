import { getSettings } from "@/lib/settings";

export default function Home() {
  const s = getSettings();
  return (
    <main className="container-page py-16">
      <h1 className="text-4xl font-bold">{s.stationName}</h1>
      <p className="text-muted">{s.tagline}</p>
    </main>
  );
}
