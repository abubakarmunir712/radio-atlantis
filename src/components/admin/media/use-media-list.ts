"use client";

import { useCallback, useEffect, useState } from "react";
import { api } from "@/lib/client/api";
import type { MediaView } from "@/lib/queries/media";

type ListResponse = { items: MediaView[]; nextBefore: number | null };

export function useMediaList(query: string) {
  const [items, setItems] = useState<MediaView[]>([]);
  const [nextBefore, setNextBefore] = useState<number | null>(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState("");

  const load = useCallback(
    async (before?: number, signal?: AbortSignal) => {
      setLoading(true);
      setError("");
      const params = new URLSearchParams();
      if (query) params.set("q", query);
      if (before) params.set("before", String(before));
      try {
        const res = await api<ListResponse>(`/api/admin/media?${params}`, { signal });
        setItems((prev) => (before ? [...prev, ...res.items] : res.items));
        setNextBefore(res.nextBefore);
      } catch (err) {
        if ((err as Error).name !== "AbortError") setError((err as Error).message);
      } finally {
        if (!signal?.aborted) setLoading(false);
      }
    },
    [query],
  );

  useEffect(() => {
    const c = new AbortController();
    const id = setTimeout(() => load(undefined, c.signal), query ? 250 : 0);
    return () => {
      clearTimeout(id);
      c.abort();
    };
  }, [load, query]);

  return {
    items,
    loading,
    error,
    hasMore: nextBefore !== null,
    loadMore: () => nextBefore && load(nextBefore),
    prepend: (m: MediaView) => setItems((prev) => [m, ...prev]),
    replace: (m: MediaView) => setItems((prev) => prev.map((x) => (x.id === m.id ? m : x))),
    remove: (id: number) => setItems((prev) => prev.filter((x) => x.id !== id)),
  };
}
