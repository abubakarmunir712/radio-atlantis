import { getT } from "@/i18n/server";

export default async function Loading() {
  const t = await getT();
  return (
    <div role="status" aria-label={t.common.loading} className="space-y-4">
      <div className="h-8 w-48 animate-pulse rounded-full bg-surface-2" />
      <div className="card h-64 animate-pulse" />
    </div>
  );
}
