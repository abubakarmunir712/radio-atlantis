import type { Metadata } from "next";
import { getT } from "@/i18n/server";
import { ErrorView } from "@/components/site/error-view";

export async function generateMetadata(): Promise<Metadata> {
  const t = await getT();
  return { title: t.errors.notFoundTitle, robots: { index: false } };
}

export default async function NotFound() {
  const t = await getT();
  return (
    <main id="main">
      <ErrorView code="404" title={t.errors.notFoundTitle} text={t.errors.notFoundText} />
    </main>
  );
}
