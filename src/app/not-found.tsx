import type { Metadata } from "next";
import { t } from "@/i18n/dictionary";
import { ErrorView } from "@/components/site/error-view";

export const metadata: Metadata = { title: t.errors.notFoundTitle, robots: { index: false } };

export default function NotFound() {
  return (
    <main id="main">
      <ErrorView code="404" title={t.errors.notFoundTitle} text={t.errors.notFoundText} />
    </main>
  );
}
