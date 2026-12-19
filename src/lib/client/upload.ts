"use client";

import type { MediaView } from "@/lib/queries/media";

export const ACCEPT = "image/jpeg,image/png,image/webp,image/gif";
export const MAX_BYTES = 8 * 1024 * 1024;

/** Upload one image with progress reporting (fetch can't report upload progress). */
export function uploadImage(
  file: File,
  { alt = "", onProgress }: { alt?: string; onProgress?: (pct: number) => void } = {},
): Promise<MediaView> {
  return new Promise((resolve, reject) => {
    if (file.size > MAX_BYTES) return reject(new Error("File too large (max 8 MB)"));
    const xhr = new XMLHttpRequest();
    xhr.open("POST", "/api/admin/media");
    xhr.responseType = "json";
    xhr.upload.onprogress = (e) => {
      if (e.lengthComputable) onProgress?.(Math.round((e.loaded / e.total) * 100));
    };
    xhr.onload = () => {
      if (xhr.status >= 200 && xhr.status < 300) resolve(xhr.response as MediaView);
      else reject(new Error((xhr.response as { error?: string } | null)?.error ?? `Upload failed (${xhr.status})`));
    };
    xhr.onerror = () => reject(new Error("Network error"));
    const form = new FormData();
    form.append("file", file);
    form.append("alt", alt);
    xhr.send(form);
  });
}

export function formatBytes(n: number): string {
  if (n < 1024) return `${n} B`;
  if (n < 1024 * 1024) return `${(n / 1024).toFixed(0)} KB`;
  return `${(n / 1024 / 1024).toFixed(1)} MB`;
}
