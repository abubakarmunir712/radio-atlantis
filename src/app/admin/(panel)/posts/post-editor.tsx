"use client";

import Link from "next/link";
import { useRouter } from "next/navigation";
import { useCallback, useEffect, useRef, useState } from "react";
import { RichEditor } from "@/components/admin/editor/rich-editor";
import { MediaField } from "@/components/admin/media/media-picker";
import { TagInput } from "@/components/admin/tag-input";
import { useToast } from "@/components/admin/toast";
import { Field, StatusPill } from "@/components/admin/ui";
import { Icon } from "@/components/icons";
import { fmt, formatDate } from "@/i18n/dictionary";
import { useLocale, useT } from "@/i18n/client";
import { api, ApiError, fieldErrors } from "@/lib/client/api";
import type { MediaView } from "@/lib/queries/media";
import { slugify } from "@/lib/slug";

export type PostForm = {
  title: string;
  slug: string;
  slugAuto: boolean;
  excerpt: string;
  contentHtml: string;
  coverMediaId: number | null;
  tags: string[];
  status: "draft" | "published";
  publishedAt: number | null;
  seoTitle: string;
  seoDescription: string;
};

export type EditorInitial = {
  id: number | null;
  form: PostForm;
  cover: MediaView | null;
  autosave: { form: PostForm; at: number } | null;
};

const AUTOSAVE_MS = 3000;

function toLocalInput(ms: number | null): string {
  if (!ms) return "";
  const d = new Date(ms);
  const pad = (n: number) => String(n).padStart(2, "0");
  return `${d.getFullYear()}-${pad(d.getMonth() + 1)}-${pad(d.getDate())}T${pad(d.getHours())}:${pad(d.getMinutes())}`;
}

export function PostEditor({ initial }: { initial: EditorInitial }) {
  const t = useT();
  const locale = useLocale();
  const p = t.admin.posts;
  const router = useRouter();
  const toast = useToast();
  const [id, setId] = useState(initial.id);
  const [savedStatus, setSavedStatus] = useState(initial.form.status);
  const [form, setForm] = useState<PostForm>(initial.form);
  const [cover, setCover] = useState<MediaView | null>(initial.cover);
  const [errors, setErrors] = useState<Record<string, string>>({});
  const [busy, setBusy] = useState(false);
  const [autoState, setAutoState] = useState<{ kind: "idle" | "saving" | "saved" | "dirty"; at?: number }>({ kind: "idle" });
  const [restore, setRestore] = useState(initial.autosave);
  const [editorKey, setEditorKey] = useState(0);
  const [mountedAt] = useState(() => Date.now());

  const dirty = useRef(false);
  const inflight = useRef<Promise<unknown> | null>(null);
  const formRef = useRef(form);
  const idRef = useRef(id);
  const statusRef = useRef(savedStatus);
  useEffect(() => {
    formRef.current = form;
    idRef.current = id;
    statusRef.current = savedStatus;
  });

  const update = useCallback((patch: Partial<PostForm>) => {
    dirty.current = true;
    setAutoState({ kind: "dirty" });
    setForm((f) => {
      const next = { ...f, ...patch };
      if (next.slugAuto && "title" in patch) next.slug = slugify(next.title);
      return next;
    });
  }, []);

  /** Background save: drafts are saved in place; published posts get a side snapshot. */
  const autosave = useCallback(async () => {
    if (!dirty.current || inflight.current) return;
    const f = formRef.current;
    const currentId = idRef.current;
    if (!currentId && !f.title && !f.contentHtml.replace(/<[^>]+>/g, "").trim()) return;
    dirty.current = false;
    setAutoState({ kind: "saving" });
    const run = (async () => {
      try {
        if (!currentId) {
          const res = await api<{ id: number; slug: string }>("/api/admin/posts", { body: { ...f, status: "draft" } });
          setId(res.id);
          idRef.current = res.id;
          setForm((cur) => (cur.slugAuto ? { ...cur, slug: res.slug } : cur));
          window.history.replaceState(null, "", `/admin/posts/${res.id}`);
        } else if (statusRef.current === "draft") {
          const res = await api<{ slug: string }>(`/api/admin/posts/${currentId}`, { method: "PUT", body: { ...f, status: "draft" } });
          setForm((cur) => (cur.slugAuto ? { ...cur, slug: res.slug } : cur));
        } else {
          await api(`/api/admin/posts/${currentId}/autosave`, { method: "PUT", body: f });
        }
        setAutoState({ kind: "saved", at: Date.now() });
      } catch (err) {
        dirty.current = true;
        setAutoState({ kind: "dirty" });
        if (err instanceof ApiError && err.status === 409) setErrors((e) => ({ ...e, slug: p.slugTaken }));
      } finally {
        inflight.current = null;
      }
    })();
    inflight.current = run;
    await run;
  }, [p.slugTaken]);

  // Debounced autosave after edits.
  useEffect(() => {
    if (autoState.kind !== "dirty") return;
    const timer = setTimeout(autosave, AUTOSAVE_MS);
    return () => clearTimeout(timer);
  }, [form, autoState.kind, autosave]);

  // Warn before leaving with unsaved changes.
  useEffect(() => {
    const onBeforeUnload = (e: BeforeUnloadEvent) => {
      if (dirty.current) e.preventDefault();
    };
    window.addEventListener("beforeunload", onBeforeUnload);
    return () => window.removeEventListener("beforeunload", onBeforeUnload);
  }, []);

  async function save(status: "draft" | "published") {
    setBusy(true);
    setErrors({});
    await inflight.current;
    const currentId = idRef.current;
    try {
      const body = { ...formRef.current, status };
      const res = currentId
        ? await api<{ id: number; slug: string }>(`/api/admin/posts/${currentId}`, { method: "PUT", body })
        : await api<{ id: number; slug: string }>("/api/admin/posts", { body });
      dirty.current = false;
      setAutoState({ kind: "saved", at: Date.now() });
      setRestore(null);
      setSavedStatus(status);
      setForm((f) => ({
        ...f,
        status,
        slug: res.slug,
        slugAuto: status === "published" ? false : f.slugAuto,
        publishedAt: status === "published" ? (f.publishedAt ?? Date.now()) : f.publishedAt,
      }));
      toast(status === "published" ? (savedStatus === "published" ? t.common.saved : p.published) : t.common.saved);
      if (!currentId) {
        setId(res.id);
        router.replace(`/admin/posts/${res.id}`);
      } else router.refresh();
    } catch (err) {
      const fe = fieldErrors(err);
      if (err instanceof ApiError && err.status === 409) fe.slug = p.slugTaken;
      setErrors(fe);
      toast(Object.values(fe)[0] ?? (err as Error).message, "error");
    } finally {
      setBusy(false);
    }
  }

  async function remove() {
    if (!id || !confirm(fmt(p.deleteConfirm, { title: form.title || "—" }))) return;
    await api(`/api/admin/posts/${id}`, { method: "DELETE" });
    dirty.current = false;
    toast(p.deleted);
    router.push("/admin/posts");
    router.refresh();
  }

  async function preview() {
    await autosave();
    await inflight.current;
    if (idRef.current) window.open(`/blog/preview/${idRef.current}`, "_blank", "noopener");
  }

  function applyRestore() {
    if (!restore) return;
    setForm(restore.form);
    setEditorKey((k) => k + 1);
    setRestore(null);
    dirty.current = true;
    setAutoState({ kind: "dirty" });
  }

  async function discardRestore() {
    if (id) await api(`/api/admin/posts/${id}/autosave`, { method: "DELETE" }).catch(() => {});
    setRestore(null);
  }

  const isScheduled = savedStatus === "published" && form.publishedAt && form.publishedAt > mountedAt;

  return (
    <div className="grid gap-6 xl:grid-cols-[1fr_20rem]">
      <div className="min-w-0 space-y-4">
        {restore && (
          <div role="status" className="flex flex-wrap items-center gap-3 rounded-xl bg-brand/15 p-3 text-sm">
            <span className="flex-1">{fmt(p.restoreAutosave, { time: formatDate(restore.at, locale, { dateStyle: "medium", timeStyle: "short" }) })}</span>
            <button type="button" className="btn-ghost py-1" onClick={applyRestore}>
              {p.restore}
            </button>
            <button type="button" className="btn-ghost py-1" onClick={discardRestore}>
              {p.discard}
            </button>
          </div>
        )}
        <Field id="post-title" label={p.fieldTitle} error={errors.title}>
          <input
            id="post-title"
            value={form.title}
            onChange={(e) => update({ title: e.target.value })}
            maxLength={200}
            className="input font-heading text-xl font-bold"
            aria-invalid={!!errors.title}
          />
        </Field>
        <Field id="post-slug" label={p.fieldSlug} hint={fmt(p.slugHint, { slug: form.slug || "…" })} error={errors.slug}>
          <input
            id="post-slug"
            value={form.slug}
            onChange={(e) =>
              update({
                slug: e.target.value.toLowerCase().replace(/[^a-z0-9-]+/g, "-").replace(/-+/g, "-").replace(/^-/, ""),
                slugAuto: false,
              })
            }
            onBlur={() => update(form.slug.replace(/-+$/, "") ? { slug: form.slug.replace(/-+$/, "") } : { slugAuto: true, slug: slugify(form.title) })}
            maxLength={100}
            className="input font-mono text-xs"
            aria-invalid={!!errors.slug}
          />
        </Field>
        <div>
          <span className="label" id="content-label">
            {p.content}
          </span>
          <RichEditor key={editorKey} label={p.content} initialHtml={form.contentHtml} onChange={(html) => update({ contentHtml: html })} />
        </div>
        <Field id="post-excerpt" label={p.fieldExcerpt} hint={p.excerptHint}>
          <textarea id="post-excerpt" rows={3} maxLength={500} value={form.excerpt} onChange={(e) => update({ excerpt: e.target.value })} className="input" />
        </Field>
      </div>

      <aside className="space-y-4 xl:sticky xl:top-6 xl:self-start">
        <div className="card space-y-3 p-4">
          <div className="flex items-center justify-between">
            <StatusPill kind={isScheduled ? "scheduled" : savedStatus}>{isScheduled ? p.scheduled : savedStatus === "published" ? p.published : p.draft}</StatusPill>
            <span className="text-xs text-muted" aria-live="polite">
              {autoState.kind === "saving"
                ? p.autosaving
                : autoState.kind === "saved" && autoState.at
                  ? fmt(p.autosaved, { time: formatDate(autoState.at, locale, { timeStyle: "short" }) })
                  : autoState.kind === "dirty"
                    ? p.unsaved
                    : ""}
            </span>
          </div>
          <div className="flex flex-wrap gap-2">
            {savedStatus === "draft" ? (
              <>
                <button type="button" className="btn-ghost" disabled={busy} onClick={() => save("draft")}>
                  {p.saveDraft}
                </button>
                <button type="button" className="btn-primary" disabled={busy} onClick={() => save("published")}>
                  {p.publish}
                </button>
              </>
            ) : (
              <>
                <button type="button" className="btn-primary" disabled={busy} onClick={() => save("published")}>
                  {p.update}
                </button>
                <button type="button" className="btn-ghost" disabled={busy} onClick={() => save("draft")}>
                  {p.unpublish}
                </button>
              </>
            )}
            <button type="button" className="btn-ghost" onClick={preview} disabled={busy}>
              <Icon name="eye" className="size-4" />
              {p.preview}
            </button>
          </div>
          {savedStatus === "published" && !isScheduled && form.slug && (
            <Link href={`/blog/${form.slug}`} target="_blank" className="inline-flex items-center gap-1 text-xs text-muted hover:text-fg">
              <Icon name="external" className="size-3.5" />/blog/{form.slug}
            </Link>
          )}
        </div>

        <div className="card space-y-4 p-4">
          <Field id="post-date" label={p.fieldPublishedAt} hint={p.publishedAtHint}>
            <input
              id="post-date"
              type="datetime-local"
              value={toLocalInput(form.publishedAt)}
              onChange={(e) => update({ publishedAt: e.target.value ? new Date(e.target.value).getTime() : null })}
              className="input"
            />
          </Field>
          <Field id="post-cover" label={p.fieldCover}>
            <MediaField
              id="post-cover"
              value={cover}
              onChange={(m) => {
                setCover(m);
                update({ coverMediaId: m?.id ?? null });
              }}
            />
          </Field>
          <Field id="post-tags" label={p.fieldTags} hint={p.tagsHint}>
            <TagInput id="post-tags" value={form.tags} onChange={(tags) => update({ tags })} />
          </Field>
        </div>

        <details className="card p-4">
          <summary className="cursor-pointer font-semibold">{p.seo}</summary>
          <div className="mt-4 space-y-4">
            <p className="hint">{p.seoHint}</p>
            <Field id="post-seo-title" label={p.fieldSeoTitle} hint={`${form.seoTitle.length}/60`}>
              <input id="post-seo-title" maxLength={120} value={form.seoTitle} onChange={(e) => update({ seoTitle: e.target.value })} placeholder={form.title} className="input" />
            </Field>
            <Field id="post-seo-desc" label={p.fieldSeoDescription} hint={`${form.seoDescription.length}/160`}>
              <textarea
                id="post-seo-desc"
                rows={3}
                maxLength={320}
                value={form.seoDescription}
                onChange={(e) => update({ seoDescription: e.target.value })}
                placeholder={form.excerpt}
                className="input"
              />
            </Field>
          </div>
        </details>

        {id && (
          <button type="button" className="inline-flex items-center gap-1.5 text-sm text-danger hover:underline" onClick={remove}>
            <Icon name="trash" className="size-4" />
            {t.common.delete}
          </button>
        )}
      </aside>
    </div>
  );
}
