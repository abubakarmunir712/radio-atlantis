import { t } from "@/i18n/dictionary";
import { ErrorView } from "@/components/site/error-view";

export default function SiteNotFound() {
  return <ErrorView code="404" title={t.errors.notFoundTitle} text={t.errors.notFoundText} />;
}
