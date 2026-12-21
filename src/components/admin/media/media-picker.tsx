"use client";

import Image from "next/image";
import { useState } from "react";
import { Icon } from "@/components/icons";
import { Modal } from "@/components/admin/modal";
import { useT } from "@/i18n/client";
import type { MediaView } from "@/lib/queries/media";
import { MediaGrid } from "./media-grid";
import { UploadDropzone } from "./upload-dropzone";
import { useMediaList } from "./use-media-list";

export function MediaPicker({ open, onClose, onSelect }: { open: boolean; onClose: () => void; onSelect: (m: MediaView) => void }) {
  const t = useT();
  return (
    <Modal open={open} onClose={onClose} title={t.admin.media.pickerTitle} wide>
      {open && <PickerBody onSelect={onSelect} />}
    </Modal>
  );
}

function PickerBody({ onSelect }: { onSelect: (m: MediaView) => void }) {
  const t = useT();
  const [q, setQ] = useState("");
  const list = useMediaList(q);
  return (
    <div className="space-y-4">
      <UploadDropzone compact onUploaded={(m) => onSelect(m)} />
      <input type="search" value={q} onChange={(e) => setQ(e.target.value)} placeholder={t.admin.media.search} aria-label={t.admin.media.search} className="input" />
      <MediaGrid
        items={list.items}
        loading={list.loading}
        hasMore={list.hasMore}
        onLoadMore={list.loadMore}
        onSelect={onSelect}
        emptyText={q ? t.admin.media.noResults : t.admin.media.empty}
      />
    </div>
  );
}

/** Form control for a single image (cover, DJ photo, logo…). */
export function MediaField({
  id,
  value,
  onChange,
  aspect = "aspect-video",
}: {
  id: string;
  value: { url: string; thumbUrl?: string; alt?: string; width?: number; height?: number } | null;
  onChange: (m: MediaView | null) => void;
  aspect?: string;
}) {
  const t = useT();
  const [open, setOpen] = useState(false);
  return (
    <div id={id}>
      {value ? (
        <div className="space-y-2">
          <div className={`relative ${aspect} max-w-sm overflow-hidden rounded-lg bg-surface-2`}>
            <Image src={value.thumbUrl ?? value.url} alt={value.alt ?? ""} fill sizes="384px" className="object-contain" />
          </div>
          <div className="flex gap-2">
            <button type="button" className="btn-ghost" onClick={() => setOpen(true)}>
              {t.admin.media.change}
            </button>
            <button type="button" className="btn-ghost" onClick={() => onChange(null)}>
              {t.admin.media.remove}
            </button>
          </div>
        </div>
      ) : (
        <button type="button" className="btn-ghost" onClick={() => setOpen(true)}>
          <Icon name="image" className="size-4" />
          {t.admin.media.choose}
        </button>
      )}
      <MediaPicker
        open={open}
        onClose={() => setOpen(false)}
        onSelect={(m) => {
          onChange(m);
          setOpen(false);
        }}
      />
    </div>
  );
}
