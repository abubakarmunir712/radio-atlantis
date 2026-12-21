"use client";

import { useEffect } from "react";
import { useT } from "@/i18n/client";
import { ErrorView } from "@/components/site/error-view";

export default function AdminError({ error, reset }: { error: Error & { digest?: string }; reset: () => void }) {
  const t = useT();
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
