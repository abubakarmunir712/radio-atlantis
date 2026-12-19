import type { Metadata } from "next";
import { t } from "@/i18n/dictionary";
import { getSettings } from "@/lib/settings";
import { PageTitle } from "@/components/site/page-title";
import { ContactForm } from "./contact-form";

export const metadata: Metadata = {
  title: t.contact.title,
  description: t.contact.description,
  alternates: { canonical: "/contact" },
};

export default function ContactPage() {
  const { contactEmail } = getSettings();
  return (
    <div className="container-page max-w-2xl py-10">
      <PageTitle title={t.contact.title}>
        <p>{t.contact.intro}</p>
        {contactEmail && (
          <p className="mt-2 text-sm">
            {t.contact.emailUs}
            <a href={`mailto:${contactEmail}`} className="font-semibold text-brand-ink underline">
              {contactEmail}
            </a>
          </p>
        )}
      </PageTitle>
      <div className="frame">
        <div className="frame-inner bg-card p-5 sm:p-8">
          <ContactForm />
        </div>
      </div>
    </div>
  );
}
