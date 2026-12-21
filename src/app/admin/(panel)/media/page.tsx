import type { Metadata } from "next";
import { getT } from "@/i18n/server";
import { PageHeader } from "@/components/admin/ui";
import { MediaLibrary } from "@/components/admin/media/media-library";

export async function generateMetadata(): Promise<Metadata> {
  const t = await getT();
  return { title: t.admin.media.title };
}

export default async function MediaPage() {
  const t = await getT();
  return (
    <>
      <PageHeader title={t.admin.media.title} />
      <MediaLibrary />
    </>
  );
}
