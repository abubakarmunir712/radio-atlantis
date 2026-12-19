import type { Metadata } from "next";
import { t } from "@/i18n/dictionary";
import { PageHeader } from "@/components/admin/ui";
import { MediaLibrary } from "@/components/admin/media/media-library";

export const metadata: Metadata = { title: t.admin.media.title };

export default function MediaPage() {
  return (
    <>
      <PageHeader title={t.admin.media.title} />
      <MediaLibrary />
    </>
  );
}
