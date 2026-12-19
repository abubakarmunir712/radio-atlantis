import type { Metadata } from "next";
import { t } from "@/i18n/dictionary";
import { listDjs } from "@/lib/queries/djs";
import { listShows } from "@/lib/queries/shows";
import { getSettings } from "@/lib/settings";
import { PageHeader } from "@/components/admin/ui";
import { ScheduleManager } from "./schedule-manager";

export const metadata: Metadata = { title: t.admin.schedule.title };

export default function SchedulePage() {
  const shows = listShows().map((s) => ({
    id: s.id,
    day: s.day,
    startTime: s.startTime,
    endTime: s.endTime,
    name: s.name,
    description: s.description,
    djId: s.djId,
    djName: s.dj?.name ?? null,
  }));
  const djs = listDjs({ activeOnly: false }).map((d) => ({ id: d.id, name: d.name }));
  return (
    <>
      <PageHeader title={t.admin.schedule.title} />
      <ScheduleManager shows={shows} djs={djs} timezone={getSettings().timezone} />
    </>
  );
}
