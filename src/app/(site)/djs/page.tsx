import type { Metadata } from "next";
import Image from "next/image";
import { fmt } from "@/i18n/dictionary";
import { getT } from "@/i18n/server";
import { listDjs } from "@/lib/queries/djs";
import { DJ_SOCIALS } from "@/lib/validators";
import { PageTitle } from "@/components/site/page-title";

export async function generateMetadata(): Promise<Metadata> {
  const t = await getT();
  return {
    title: t.djs.title,
    description: t.djs.description,
    alternates: { canonical: "/djs" },
  };
}

export default async function DjsPage() {
  const t = await getT();
  const djs = listDjs();
  return (
    <div className="container-page py-10">
      <PageTitle title={t.djs.title}>
        <p>{t.djs.description}</p>
      </PageTitle>
      {djs.length === 0 ? (
        <p className="border-(length:--bw) border-dashed border-line-soft p-10 text-center text-muted">{t.djs.empty}</p>
      ) : (
        <ul className="grid gap-6 sm:grid-cols-2 lg:grid-cols-3">
          {djs.map((dj) => (
            <li key={dj.id} id={dj.slug} className="scroll-mt-24 overflow-hidden rounded-xl border-(length:--bw) border-line bg-card target:shadow-(--shadow-brand)">
              <div className="aspect-square overflow-hidden border-b-(length:--bw) border-line bg-brand">
                {dj.photo && <Image src={dj.photo.url} alt={dj.photo.alt || dj.name} width={dj.photo.width} height={dj.photo.height} sizes="(min-width: 1024px) 33vw, (min-width: 640px) 50vw, 100vw" className="size-full object-cover grayscale-[35%] contrast-[1.05] transition hover:grayscale-0" />}
              </div>
              <div className="p-5">
                <h2 className="display text-3xl">{dj.name}</h2>
                {dj.role && <p className="kicker mt-1 text-brand-ink">{dj.role}</p>}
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
                          className="kicker inline-block rounded-full bg-surface-2 px-3 py-1 transition-colors hover:bg-fg hover:text-bg"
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
