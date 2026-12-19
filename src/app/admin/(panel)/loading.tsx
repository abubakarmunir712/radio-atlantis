import { t } from "@/i18n/dictionary";

export default function Loading() {
  return (
    <div role="status" aria-label={t.common.loading} className="space-y-4">
      <div className="h-8 w-48 animate-pulse rounded-full bg-surface-2" />
      <div className="card h-64 animate-pulse" />
    </div>
  );
}
