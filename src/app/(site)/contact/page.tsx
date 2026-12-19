import type { Metadata } from "next";
import { t } from "@/i18n/dictionary";
import { getSettings } from "@/lib/settings";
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
      <h1 className="text-4xl font-bold">{t.contact.title}</h1>
      <p className="mt-2 text-muted">{t.contact.intro}</p>
      {contactEmail && (
        <p className="mt-2 text-sm text-muted">
          {t.contact.emailUs}
          <a href={`mailto:${contactEmail}`} className="text-brand underline">
            {contactEmail}
          </a>
        </p>
      )}
      <div className="card mt-8 p-6">
        <ContactForm />
      </div>
    </div>
  );
}
