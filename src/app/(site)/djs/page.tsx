import type { Metadata } from "next";
import Image from "next/image";
import { fmt, t } from "@/i18n/dictionary";
import { listDjs } from "@/lib/queries/djs";
import { DJ_SOCIALS } from "@/lib/validators";

export const metadata: Metadata = {
  title: t.djs.title,
  description: t.djs.description,
  alternates: { canonical: "/djs" },
};

export default function DjsPage() {
  const djs = listDjs();
  return (
    <div className="container-page py-10">
      <h1 className="text-4xl font-bold">{t.djs.title}</h1>
      <p className="mt-2 text-muted">{t.djs.description}</p>
      {djs.length === 0 ? (
        <p className="card mt-8 p-10 text-center text-muted">{t.djs.empty}</p>
      ) : (
        <ul className="mt-8 grid gap-6 sm:grid-cols-2 lg:grid-cols-3">
          {djs.map((dj) => (
            <li key={dj.id} id={dj.slug} className="card scroll-mt-24 overflow-hidden target:ring-2 target:ring-brand">
              <div className="aspect-square bg-gradient-to-br from-brand/30 to-accent/30">
                {dj.photo && <Image src={dj.photo.url} alt={dj.photo.alt || dj.name} width={dj.photo.width} height={dj.photo.height} sizes="(min-width: 1024px) 33vw, (min-width: 640px) 50vw, 100vw" className="size-full object-cover" />}
              </div>
              <div className="p-5">
                <h2 className="text-xl font-bold">{dj.name}</h2>
                {dj.role && <p className="text-sm text-brand">{dj.role}</p>}
                {dj.bio && <p className="mt-3 text-sm whitespace-pre-line text-muted">{dj.bio}</p>}
                {Object.keys(dj.socials).length > 0 && (
                  <ul className="mt-4 flex flex-wrap gap-2">
                    {DJ_SOCIALS.filter((k) => dj.socials[k]).map((k) => (
                      <li key={k}>
                        <a
                          href={dj.socials[k]}
                          target="_blank"
                          rel="noopener noreferrer"
                          aria-label={fmt(t.djs.socials, { name: dj.name, network: t.socials[k] })}
                          className="inline-block rounded-full border border-border px-3 py-1 text-xs text-muted hover:border-brand hover:text-fg"
                        >
                          {t.socials[k]}
                        </a>
                      </li>
                    ))}
                  </ul>
                )}
              </div>
            </li>
          ))}
        </ul>
      )}
    </div>
  );
}
