"use client";

import { useSyncExternalStore } from "react";

// Upload progress for images being uploaded into the editor, keyed by the
// figure node's transient uploadId. Kept outside the document so progress
// ticks don't create undo history.

const progress = new Map<string, number>();
const listeners = new Set<() => void>();

export const uploadProgress = {
  set(id: string, pct: number) {
    progress.set(id, pct);
    listeners.forEach((l) => l());
  },
  clear(id: string) {
    progress.delete(id);
    listeners.forEach((l) => l());
  },
};

function subscribe(l: () => void) {
  listeners.add(l);
  return () => listeners.delete(l);
}

export function useUploadProgress(id: string | null): number | null {
  return useSyncExternalStore(
    subscribe,
    () => (id ? (progress.get(id) ?? 0) : null),
    () => null,
  );
}
