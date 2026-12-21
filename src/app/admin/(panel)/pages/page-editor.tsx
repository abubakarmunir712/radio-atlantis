"use client";

import Link from "next/link";
import { useRouter } from "next/navigation";
import { useEffect, useRef, useState } from "react";
import { RichEditor } from "@/components/admin/editor/rich-editor";
import { useToast } from "@/components/admin/toast";
import { Field } from "@/components/admin/ui";
import { Icon } from "@/components/icons";
import { fmt } from "@/i18n/dictionary";
import { useT } from "@/i18n/client";
import { api, ApiError, fieldErrors } from "@/lib/client/api";
import { slugify } from "@/lib/slug";

export type PageForm = {
  title: string;
  slug: string;
  contentHtml: string;
  seoTitle: string;
  seoDescription: string;
  published: boolean;
  showInNav: boolean;
  sortOrder: number;
};

export function PageEditor({ id, initial }: { id: number | null; initial: PageForm }) {
  const t = useT();
  const pg = t.admin.pages;
  const router = useRouter();
  const toast = useToast();
  const [form, setForm] = useState(initial);
  const [slugTouched, setSlugTouched] = useState(id !== null);
  const [errors, setErrors] = useState<Record<string, string>>({});
  const [busy, setBusy] = useState(false);
  const dirty = useRef(false);

  useEffect(() => {
    const h = (e: BeforeUnloadEvent) => {
      if (dirty.current) e.preventDefault();
    };
    window.addEventListener("beforeunload", h);
    return () => window.removeEventListener("beforeunload", h);
  }, []);

  const update = (patch: Partial<PageForm>) => {
    dirty.current = true;
    setForm((f) => ({ ...f, ...patch, ...(!slugTouched && patch.title !== undefined ? { slug: slugify(patch.title) } : {}) }));
  };

  async function save(e: React.FormEvent) {
    e.preventDefault();
    setBusy(true);
    setErrors({});
    try {
      const res = await api<{ id: number }>(id ? `/api/admin/pages/${id}` : "/api/admin/pages", { method: id ? "PUT" : "POST", body: form });
      dirty.current = false;
      toast(t.common.saved);
      if (!id) router.replace(`/admin/pages/${res.id}`);
      else router.refresh();
    } catch (err) {
      const fe = fieldErrors(err);
      if (err instanceof ApiError && err.status === 409) fe.slug = t.admin.posts.slugTaken;
      if (fe.slug === "reserved") fe.slug = pg.reserved;
      setErrors(fe);
    } finally {
      setBusy(false);
    }
  }

  async function remove() {
    if (!id || !confirm(fmt(pg.deleteConfirm, { title: form.title }))) return;
    await api(`/api/admin/pages/${id}`, { method: "DELETE" });
    dirty.current = false;
    router.push("/admin/pages");
    router.refresh();
  }

  return (
    <form onSubmit={save} className="grid gap-6 xl:grid-cols-[1fr_18rem]">
      <div className="min-w-0 space-y-4">
        <Field id="page-title" label={pg.fieldTitle} error={errors.title}>
          <input id="page-title" required maxLength={200} value={form.title} onChange={(e) => update({ title: e.target.value })} className="input font-heading text-xl font-bold" />
        </Field>
        <Field id="page-slug" label={pg.fieldSlug} hint={fmt(pg.slugHint, { slug: form.slug })} error={errors.slug}>
          <input
            id="page-slug"
            required
            maxLength={100}
            value={form.slug}
            onChange={(e) => {
              setSlugTouched(true);
              update({ slug: e.target.value.toLowerCase().replace(/[^a-z0-9-]+/g, "-") });
            }}
            className="input font-mono text-xs"
          />
        </Field>
        <div>
          <span className="label">{t.admin.posts.content}</span>
          <RichEditor label={t.admin.posts.content} initialHtml={form.contentHtml} onChange={(html) => update({ contentHtml: html })} />
        </div>
      </div>
      <aside className="space-y-4 xl:sticky xl:top-6 xl:self-start">
        <div className="card space-y-3 p-4">
          <label className="flex items-center gap-2 text-sm">
            <input type="checkbox" checked={form.published} onChange={(e) => update({ published: e.target.checked })} className="size-4 accent-[var(--brand)]" />
            {pg.published}
          </label>
          <label className="flex items-center gap-2 text-sm">
            <input type="checkbox" checked={form.showInNav} onChange={(e) => update({ showInNav: e.target.checked })} className="size-4 accent-[var(--brand)]" />
            {pg.showInNav}
          </label>
          <Field id="page-order" label={pg.sortOrder}>
            <input id="page-order" type="number" min={-1000} max={1000} value={form.sortOrder} onChange={(e) => update({ sortOrder: Number(e.target.value) || 0 })} className="input" />
          </Field>
          <div className="flex flex-wrap gap-2">
            <button className="btn-primary" disabled={busy}>
              {busy ? t.common.saving : t.common.save}
            </button>
            {id && form.published && (
              <Link href={`/${form.slug}`} target="_blank" className="btn-ghost">
                <Icon name="external" className="size-4" />
                {pg.view}
              </Link>
            )}
          </div>
        </div>
        <details className="card p-4">
          <summary className="cursor-pointer font-semibold">{t.admin.posts.seo}</summary>
          <div className="mt-4 space-y-4">
            <Field id="page-seo-title" label={t.admin.posts.fieldSeoTitle}>
              <input id="page-seo-title" maxLength={120} value={form.seoTitle} onChange={(e) => update({ seoTitle: e.target.value })} className="input" />
            </Field>
            <Field id="page-seo-desc" label={t.admin.posts.fieldSeoDescription}>
              <textarea id="page-seo-desc" rows={3} maxLength={320} value={form.seoDescription} onChange={(e) => update({ seoDescription: e.target.value })} className="input" />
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
    </form>
  );
}
