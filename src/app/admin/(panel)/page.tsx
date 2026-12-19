import type { Metadata } from "next";
import { t } from "@/i18n/dictionary";
import { PageHeader } from "@/components/admin/ui";

export const metadata: Metadata = { title: t.admin.dashboard.title };

export default function DashboardPage() {
  return <PageHeader title={t.admin.dashboard.title} />;
}
