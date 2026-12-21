"use client";

import Image from "next/image";
import { useState } from "react";
import { Icon } from "@/components/icons";
import { Modal } from "@/components/admin/modal";
import { useToast } from "@/components/admin/toast";
import { Field } from "@/components/admin/ui";
import { fmt, formatDate } from "@/i18n/dictionary";
import { useLocale, useT } from "@/i18n/client";
import { api, ApiError } from "@/lib/client/api";
import { formatBytes } from "@/lib/client/upload";
import type { MediaView } from "@/lib/queries/media";
import { MediaGrid } from "./media-grid";
import { UploadDropzone } from "./upload-dropzone";
import { useMediaList } from "./use-media-list";

export function MediaLibrary() {
  const t = useT();
  const [q, setQ] = useState("");
  const list = useMediaList(q);
  const [selected, setSelected] = useState<MediaView | null>(null);

  return (
    <div className="space-y-6">
      <UploadDropzone onUploaded={list.prepend} />
      <div className="relative max-w-md">
        <Icon name="search" className="pointer-events-none absolute top-1/2 left-3 size-4 -translate-y-1/2 text-muted" />
        <input
          type="search"
          value={q}
          onChange={(e) => setQ(e.target.value)}
          placeholder={t.admin.media.search}
          aria-label={t.admin.media.search}
          className="input pl-9"
        />
      </div>
      {list.error && <p role="alert" className="text-sm text-danger">{list.error}</p>}
      <MediaGrid
        items={list.items}
        loading={list.loading}
        hasMore={list.hasMore}
        onLoadMore={list.loadMore}
        onSelect={setSelected}
        emptyText={q ? t.admin.media.noResults : t.admin.media.empty}
      />
      <MediaDetails
        media={selected}
        onClose={() => setSelected(null)}
        onSaved={(m) => {
          list.replace(m);
          setSelected(m);
        }}
        onDeleted={(id) => {
          list.remove(id);
          setSelected(null);
        }}
      />
    </div>
  );
}

function MediaDetails({
  media,
  onClose,
  onSaved,
  onDeleted,
}: {
  media: MediaView | null;
  onClose: () => void;
  onSaved: (m: MediaView) => void;
  onDeleted: (id: number) => void;
}) {
  const t = useT();
  const locale = useLocale();
  const toast = useToast();
  const [busy, setBusy] = useState(false);
  const [copied, setCopied] = useState(false);

  async function save(e: React.FormEvent<HTMLFormElement>) {
    e.preventDefault();
    if (!media) return;
    const f = new FormData(e.currentTarget);
    setBusy(true);
    try {
      const m = await api<MediaView>(`/api/admin/media/${media.id}`, {
        method: "PATCH",
        body: { alt: f.get("alt"), caption: f.get("caption") },
      });
      onSaved(m);
      toast(t.common.saved);
    } catch (err) {
      toast((err as Error).message, "error");
    } finally {
      setBusy(false);
    }
  }

  async function remove() {
    if (!media || !confirm(t.admin.media.deleteConfirm)) return;
    setBusy(true);
    try {
      try {
        await api(`/api/admin/media/${media.id}`, { method: "DELETE" });
      } catch (err) {
        if (err instanceof ApiError && err.status === 409) {
          const usage = (err.data?.usage as string[]) ?? [];
          if (!confirm(fmt(t.admin.media.inUse, { list: usage.join(", ") }))) return;
          await api(`/api/admin/media/${media.id}?force=1`, { method: "DELETE" });
        } else throw err;
      }
      onDeleted(media.id);
      toast(t.admin.media.deleted);
    } catch (err) {
      toast((err as Error).message, "error");
    } finally {
      setBusy(false);
    }
  }

  async function copy() {
    if (!media) return;
    await navigator.clipboard.writeText(new URL(media.url, location.href).toString());
    setCopied(true);
    setTimeout(() => setCopied(false), 1500);
  }

  return (
    <Modal open={!!media} onClose={onClose} title={t.admin.media.details} wide>
      {media && (
        <div className="grid gap-6 md:grid-cols-[1fr_20rem]">
          <div className="grid place-items-center rounded-lg bg-bg p-2">
            <Image src={media.url} alt={media.alt} width={media.width} height={media.height} className="max-h-[60dvh] w-auto rounded-lg object-contain" />
          </div>
          <div className="space-y-4">
            <dl className="grid grid-cols-[auto_1fr] gap-x-4 gap-y-1 text-sm">
              <dt className="text-muted">{t.admin.media.dimensions}</dt>
              <dd>
                {media.width} × {media.height}
              </dd>
              <dt className="text-muted">{t.admin.media.fileSize}</dt>
              <dd>{formatBytes(media.size)}</dd>
              <dt className="text-muted">{t.admin.media.type}</dt>
              <dd>{media.mime}</dd>
              <dt className="text-muted">{t.admin.media.uploaded}</dt>
              <dd>{formatDate(media.createdAt, locale, { dateStyle: "medium", timeStyle: "short" })}</dd>
              <dt className="sr-only">{t.admin.media.fileName}</dt>
              <dd className="col-span-2 truncate text-xs text-muted">{media.originalName}</dd>
            </dl>
            <form key={media.id} onSubmit={save} className="space-y-3">
              <Field id="media-alt" label={t.admin.editor.alt} hint={t.admin.editor.altHint}>
                <input id="media-alt" name="alt" defaultValue={media.alt} maxLength={300} className="input" />
              </Field>
              <Field id="media-caption" label={t.admin.editor.caption}>
                <input id="media-caption" name="caption" defaultValue={media.caption} maxLength={500} className="input" />
              </Field>
              <button className="btn-primary" disabled={busy}>
                {t.common.save}
              </button>
            </form>
            <div className="flex flex-wrap gap-2 border-t border-border pt-4">
              <button type="button" className="btn-ghost" onClick={copy}>
                <Icon name={copied ? "check" : "copy"} className="size-4" />
                {copied ? t.common.copied : t.admin.media.copyUrl}
              </button>
              <button type="button" className="btn-danger" onClick={remove} disabled={busy}>
                <Icon name="trash" className="size-4" />
                {t.common.delete}
              </button>
            </div>
          </div>
        </div>
      )}
    </Modal>
  );
}
