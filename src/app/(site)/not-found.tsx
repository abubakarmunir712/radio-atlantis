import { getT } from "@/i18n/server";
import { ErrorView } from "@/components/site/error-view";

export default async function SiteNotFound() {
  const t = await getT();
  return <ErrorView code="404" title={t.errors.notFoundTitle} text={t.errors.notFoundText} />;
}
