import type { Metadata } from "next";
import { count, eq } from "drizzle-orm";
import { db, schema } from "@/db";
import { t } from "@/i18n/dictionary";
import { requireAdmin } from "@/lib/auth/session";
import { getSettings } from "@/lib/settings";
import { AdminShell } from "@/components/admin/admin-shell";

export const metadata: Metadata = {
  title: { default: t.admin.title, template: `%s · ${t.admin.title}` },
  robots: { index: false, follow: false },
};

export default async function AdminLayout({ children }: LayoutProps<"/admin">) {
  await requireAdmin();
  const [{ n: unread }] = db()
    .select({ n: count() })
    .from(schema.contactMessages)
    .where(eq(schema.contactMessages.read, false))
    .all();
  return (
    <AdminShell stationName={getSettings().stationName} unread={unread}>
      {children}
    </AdminShell>
  );
}
