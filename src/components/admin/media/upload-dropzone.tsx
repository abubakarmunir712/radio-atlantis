"use client";

import { useRef, useState } from "react";
import { Icon } from "@/components/icons";
import { useT } from "@/i18n/client";
import type { MediaView } from "@/lib/queries/media";
import { ACCEPT, uploadImage } from "@/lib/client/upload";

type Job = { id: number; name: string; pct: number; error?: string };

export function UploadDropzone({ onUploaded, compact = false }: { onUploaded: (m: MediaView) => void; compact?: boolean }) {
  const t = useT();
  const input = useRef<HTMLInputElement>(null);
  const [drag, setDrag] = useState(false);
  const [jobs, setJobs] = useState<Job[]>([]);

  function update(id: number, patch: Partial<Job>) {
    setJobs((js) => js.map((j) => (j.id === id ? { ...j, ...patch } : j)));
  }

  async function handleFiles(files: FileList | File[]) {
    const list = Array.from(files).filter((f) => f.type.startsWith("image/") || f.type === "");
    // Upload a few at a time.
    const queue = list.map((file, i) => ({ file, id: Date.now() + i }));
    setJobs((js) => [...queue.map((q) => ({ id: q.id, name: q.file.name, pct: 0 })), ...js]);
    const worker = async () => {
      for (let next = queue.shift(); next; next = queue.shift()) {
        const { file, id } = next;
        try {
          const m = await uploadImage(file, { onProgress: (pct) => update(id, { pct }) });
          onUploaded(m);
          setJobs((js) => js.filter((j) => j.id !== id));
        } catch (err) {
          update(id, { error: (err as Error).message });
        }
      }
    };
    await Promise.all([worker(), worker(), worker()]);
  }

  return (
    <div>
      <button
        type="button"
        onClick={() => input.current?.click()}
        onDragOver={(e) => {
          e.preventDefault();
          setDrag(true);
        }}
        onDragLeave={() => setDrag(false)}
        onDrop={(e) => {
          e.preventDefault();
          setDrag(false);
          if (e.dataTransfer.files.length) handleFiles(e.dataTransfer.files);
        }}
        className={`flex w-full flex-col items-center justify-center gap-2 rounded-xl border-2 border-dashed text-center transition-colors ${
          compact ? "p-4" : "p-8"
        } ${drag ? "border-brand bg-brand/10" : "border-border hover:border-muted"}`}
      >
        <Icon name="upload" className="size-7 text-muted" />
        <span className="text-sm font-medium">{t.admin.media.dropHere}</span>
        <span className="text-xs text-muted">{t.admin.media.types}</span>
      </button>
      <input
        ref={input}
        type="file"
        accept={ACCEPT}
        multiple
        className="sr-only"
        tabIndex={-1}
        aria-label={t.admin.media.upload}
        onChange={(e) => {
          if (e.target.files) handleFiles(e.target.files);
          e.target.value = "";
        }}
      />
      {jobs.length > 0 && (
        <ul className="mt-3 space-y-2" aria-live="polite">
          {jobs.map((j) => (
            <li key={j.id} className="rounded-lg bg-surface-2 px-3 py-2 text-sm">
              <div className="flex justify-between gap-3">
                <span className="truncate">{j.name}</span>
                {j.error ? (
                  <button type="button" className="text-xs text-muted hover:text-fg" onClick={() => setJobs((js) => js.filter((x) => x.id !== j.id))}>
                    {t.common.close}
                  </button>
                ) : (
                  <span className="text-muted tabular-nums">{j.pct}%</span>
                )}
              </div>
              {j.error ? (
                <p className="mt-1 text-xs text-danger" role="alert">
                  {j.error}
                </p>
              ) : (
                <div className="mt-1.5 h-1.5 overflow-hidden rounded-full bg-bg" role="progressbar" aria-valuenow={j.pct} aria-valuemin={0} aria-valuemax={100} aria-label={j.name}>
                  <div className="h-full bg-brand transition-[width]" style={{ width: `${j.pct}%` }} />
                </div>
              )}
            </li>
          ))}
        </ul>
      )}
    </div>
  );
}
