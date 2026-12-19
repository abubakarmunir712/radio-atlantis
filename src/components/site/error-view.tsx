import Link from "next/link";
import { Icon } from "@/components/icons";
import { t } from "@/i18n/dictionary";

export function ErrorView({ code, title, text, action }: { code: string; title: string; text: string; action?: React.ReactNode }) {
  return (
    <div className="container-page grid min-h-[60dvh] place-items-center py-16 text-center">
      <div>
        <Icon name="radio" className="mx-auto size-14 text-brand" />
        <p className="mt-4 font-mono text-sm text-muted">{code}</p>
        <h1 className="mt-2 text-3xl font-bold sm:text-4xl">{title}</h1>
        <p className="mx-auto mt-3 max-w-md text-muted">{text}</p>
        <div className="mt-6 flex justify-center gap-3">
          {action}
          <Link href="/" className="btn-primary">
            {t.errors.goHome}
          </Link>
        </div>
      </div>
    </div>
  );
}
