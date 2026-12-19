"use client";

import { useEffect } from "react";
import { t } from "@/i18n/dictionary";
import { ErrorView } from "@/components/site/error-view";

export default function AdminError({ error, reset }: { error: Error & { digest?: string }; reset: () => void }) {
  useEffect(() => console.error(error), [error]);
  return (
    <ErrorView
      code={error.digest ? `500 · ${error.digest}` : "500"}
      title={t.errors.serverTitle}
      text={t.errors.serverText}
      action={
        <button type="button" className="btn-ghost" onClick={reset}>
          {t.common.retry}
        </button>
      }
    />
  );
}
