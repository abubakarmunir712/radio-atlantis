import type { Metadata } from "next";
import { t } from "@/i18n/dictionary";
import { env } from "@/lib/env";
import { getSettings } from "@/lib/settings";
import { PageHeader } from "@/components/admin/ui";
import { SettingsForm } from "./settings-form";

export const metadata: Metadata = { title: t.admin.settings.title };

export default function SettingsPage() {
  return (
    <>
      <PageHeader title={t.admin.settings.title} />
      <SettingsForm initial={getSettings()} envStreamUrl={env().STREAM_URL} />
    </>
  );
}
