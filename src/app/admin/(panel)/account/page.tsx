import type { Metadata } from "next";
import { fmt } from "@/i18n/dictionary";
import { getT } from "@/i18n/server";
import { requireAdmin } from "@/lib/auth/session";
import { PageHeader } from "@/components/admin/ui";
import { PasswordForm } from "./password-form";

export async function generateMetadata(): Promise<Metadata> {
  const t = await getT();
  return { title: t.admin.account.title };
}

export default async function AccountPage() {
  const t = await getT();
  const user = await requireAdmin();
  return (
    <div className="max-w-lg">
      <PageHeader title={t.admin.account.title} />
      <p className="mb-6 text-sm text-muted">{fmt(t.admin.account.signedInAs, { email: user.email })}</p>
      <section className="card p-6">
        <h2 className="mb-4 text-lg font-semibold">{t.admin.account.changePassword}</h2>
        <PasswordForm />
      </section>
    </div>
  );
}
