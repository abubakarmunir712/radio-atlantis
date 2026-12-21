"use client";

import Link from "next/link";
import { useT } from "@/i18n/client";

export function ErrorView({ code, title, text, action }: { code: string; title: string; text: string; action?: React.ReactNode }) {
  const t = useT();
  return (
    <div className="container-page py-12 sm:py-20">
      <div className="frame">
        <div className="frame-inner grid gap-8 bg-card p-6 sm:grid-cols-[auto_1fr] sm:items-center sm:p-10">
          {/* A stopped record. */}
          <div className="vinyl mx-auto size-40 sm:size-52" aria-hidden="true">
            <div className="vinyl-label grid place-items-center bg-brand">
              <span className="display text-2xl text-brand-contrast">{code.split(" ")[0]}</span>
            </div>
          </div>
          <div>
            <p className="kicker text-muted">{code}</p>
            <h1 className="display mt-2 text-[clamp(2.75rem,8vw,5.5rem)]">{title}</h1>
            <p className="mt-4 max-w-md text-muted">{text}</p>
            <div className="mt-6 flex flex-wrap gap-3">
              <Link href="/" className="btn-primary">
                {t.errors.goHome}
              </Link>
              {action}
            </div>
          </div>
        </div>
      </div>
    </div>
  );
}
