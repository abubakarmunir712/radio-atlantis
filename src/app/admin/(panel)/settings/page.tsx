import type { Metadata } from "next";
import { getT } from "@/i18n/server";
import { env } from "@/lib/env";
import { getSettings } from "@/lib/settings";
import { PageHeader } from "@/components/admin/ui";
import { SettingsForm } from "./settings-form";

export async function generateMetadata(): Promise<Metadata> {
  const t = await getT();
  return { title: t.admin.settings.title };
}

export default async function SettingsPage() {
  const t = await getT();
  return (
    <>
      <PageHeader title={t.admin.settings.title} />
      <SettingsForm initial={getSettings()} envStreamUrl={env().STREAM_URL} />
    </>
  );
}
