import type { Metadata } from "next";
import { t } from "@/i18n/dictionary";
import { listDjs } from "@/lib/queries/djs";
import { PageHeader } from "@/components/admin/ui";
import { DjsManager, type DjRow } from "./djs-manager";

export const metadata: Metadata = { title: t.admin.djs.title };

export default function DjsPage() {
  const djs: DjRow[] = listDjs({ activeOnly: false }).map((d) => ({
    id: d.id,
    name: d.name,
    slug: d.slug,
    sonicUsername: d.sonicUsername,
    role: d.role,
    bio: d.bio,
    photoMediaId: d.photoMediaId,
    photo: d.photo ? { url: d.photo.url, thumbUrl: d.photo.thumbUrl, alt: d.photo.alt } : null,
    socials: d.socials,
    active: d.active,
  }));
  return (
    <>
      <PageHeader title={t.admin.djs.title} />
      <DjsManager djs={djs} />
    </>
  );
}
