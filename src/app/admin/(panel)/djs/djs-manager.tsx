"use client";

import Image from "next/image";
import { useRouter } from "next/navigation";
import { useState } from "react";
import { MediaField } from "@/components/admin/media/media-picker";
import { Modal } from "@/components/admin/modal";
import { useToast } from "@/components/admin/toast";
import { EmptyState, Field, StatusPill } from "@/components/admin/ui";
import { Icon } from "@/components/icons";
import { fmt } from "@/i18n/dictionary";
import { useT } from "@/i18n/client";
import { api, ApiError, fieldErrors } from "@/lib/client/api";
import { DJ_SOCIALS } from "@/lib/validators";

type Photo = { url: string; thumbUrl: string; alt: string } | null;

export type DjRow = {
  id: number;
  name: string;
  slug: string;
  sonicUsername: string;
  role: string;
  bio: string;
  photoMediaId: number | null;
  photo: Photo;
  socials: Record<string, string>;
  active: boolean;
};

type Draft = Omit<DjRow, "id"> & { id?: number };
const blank: Draft = { name: "", slug: "", sonicUsername: "", role: "", bio: "", photoMediaId: null, photo: null, socials: {}, active: true };

export function DjsManager({ djs }: { djs: DjRow[] }) {
  const t = useT();
  const d = t.admin.djs;
  const router = useRouter();
  const toast = useToast();
  const [order, setOrder] = useState(djs);
  const [editing, setEditing] = useState<Draft | null>(null);
  const [errors, setErrors] = useState<Record<string, string>>({});
  const [busy, setBusy] = useState(false);
  const [prevDjs, setPrevDjs] = useState(djs);
  if (prevDjs !== djs) {
    setPrevDjs(djs);
    setOrder(djs);
  }

  async function move(index: number, dir: -1 | 1) {
    const next = [...order];
    const target = index + dir;
    if (target < 0 || target >= next.length) return;
    [next[index], next[target]] = [next[target], next[index]];
    setOrder(next);
    await api("/api/admin/djs/reorder", { body: { ids: next.map((x) => x.id) } }).catch((err) => toast(err.message, "error"));
  }

  async function save(e: React.FormEvent) {
    e.preventDefault();
    if (!editing) return;
    setBusy(true);
    setErrors({});
    try {
      const { id, photo: _photo, ...body } = editing;
      void _photo;
      await api(id ? `/api/admin/djs/${id}` : "/api/admin/djs", { method: id ? "PUT" : "POST", body });
      toast(t.common.saved);
      setEditing(null);
      router.refresh();
    } catch (err) {
      const fe = fieldErrors(err);
      if (err instanceof ApiError && err.status === 409) fe.slug = t.admin.posts.slugTaken;
      setErrors(fe);
    } finally {
      setBusy(false);
    }
  }

  async function remove(dj: DjRow) {
    if (!confirm(fmt(d.deleteConfirm, { name: dj.name }))) return;
    await api(`/api/admin/djs/${dj.id}`, { method: "DELETE" });
    router.refresh();
  }

  return (
    <>
      <div className="mb-4 flex justify-end">
        <button type="button" className="btn-primary" onClick={() => setEditing({ ...blank })}>
          <Icon name="plus" className="size-4" />
          {d.add}
        </button>
      </div>
      {order.length === 0 ? (
        <EmptyState icon="users" text={d.empty} />
      ) : (
        <ul className="card divide-y divide-border">
          {order.map((dj, i) => (
            <li key={dj.id} className="flex items-center gap-3 p-3">
              <div className="flex flex-col">
                <button type="button" className="rounded-full p-0.5 text-muted hover:text-fg disabled:opacity-30" disabled={i === 0} aria-label={`${d.moveUp}: ${dj.name}`} onClick={() => move(i, -1)}>
                  <Icon name="chevronUp" className="size-4" />
                </button>
                <button type="button" className="rounded-full p-0.5 text-muted hover:text-fg disabled:opacity-30" disabled={i === order.length - 1} aria-label={`${d.moveDown}: ${dj.name}`} onClick={() => move(i, 1)}>
                  <Icon name="chevronDown" className="size-4" />
                </button>
              </div>
              <div className="size-12 shrink-0 overflow-hidden rounded-full bg-surface-2">
                {dj.photo && <Image src={dj.photo.thumbUrl} alt="" width={48} height={48} className="size-full object-cover" />}
              </div>
              <div className="min-w-0 flex-1">
                <p className="font-medium">
                  {dj.name} {!dj.active && <StatusPill kind="muted">{d.hidden}</StatusPill>}
                </p>
                <p className="truncate text-sm text-muted">{dj.role}</p>
              </div>
              <button type="button" className="btn-ghost py-1" onClick={() => setEditing({ ...dj })}>
                {t.common.edit}
              </button>
              <button type="button" className="rounded-full p-2 text-muted hover:text-danger" aria-label={`${t.common.delete} ${dj.name}`} onClick={() => remove(dj)}>
                <Icon name="trash" className="size-4" />
              </button>
            </li>
          ))}
        </ul>
      )}

      <Modal open={!!editing} onClose={() => setEditing(null)} title={editing?.id ? d.edit : d.add} wide>
        {editing && (
          <form onSubmit={save} className="grid gap-4 md:grid-cols-2">
            <div className="space-y-4">
              <Field id="dj-name" label={d.name} error={errors.name}>
                <input id="dj-name" required maxLength={120} value={editing.name} onChange={(e) => setEditing({ ...editing, name: e.target.value })} className="input" />
              </Field>
              <Field id="dj-role" label={d.role}>
                <input id="dj-role" maxLength={120} placeholder={d.rolePlaceholder} value={editing.role} onChange={(e) => setEditing({ ...editing, role: e.target.value })} className="input" />
              </Field>
              <Field id="dj-slug" label={d.slug} error={errors.slug}>
                <input id="dj-slug" maxLength={100} value={editing.slug} onChange={(e) => setEditing({ ...editing, slug: e.target.value.toLowerCase() })} className="input font-mono text-xs" />
              </Field>
              <Field id="dj-sonic" label={d.sonicUsername} hint={d.sonicHint}>
                <input id="dj-sonic" maxLength={120} value={editing.sonicUsername} onChange={(e) => setEditing({ ...editing, sonicUsername: e.target.value })} className="input" />
              </Field>
              <Field id="dj-bio" label={d.bio}>
                <textarea id="dj-bio" rows={5} maxLength={3000} value={editing.bio} onChange={(e) => setEditing({ ...editing, bio: e.target.value })} className="input" />
              </Field>
              <label className="flex items-center gap-2 text-sm">
                <input type="checkbox" checked={editing.active} onChange={(e) => setEditing({ ...editing, active: e.target.checked })} className="size-4 accent-[var(--brand)]" />
                {d.active}
              </label>
            </div>
            <div className="space-y-4">
              <Field id="dj-photo" label={d.photo}>
                <MediaField
                  id="dj-photo"
                  aspect="aspect-square"
                  value={editing.photo}
                  onChange={(m) => setEditing({ ...editing, photoMediaId: m?.id ?? null, photo: m ? { url: m.url, thumbUrl: m.thumbUrl, alt: m.alt } : null })}
                />
              </Field>
              <fieldset className="space-y-2">
                <legend className="label">{d.socials}</legend>
                {DJ_SOCIALS.map((k) => (
                  <div key={k} className="flex items-center gap-2">
                    <label htmlFor={`dj-s-${k}`} className="w-24 shrink-0 text-xs text-muted">
                      {t.socials[k]}
                    </label>
                    <input
                      id={`dj-s-${k}`}
                      type="url"
                      placeholder="https://"
                      value={editing.socials[k] ?? ""}
                      onChange={(e) => setEditing({ ...editing, socials: { ...editing.socials, [k]: e.target.value } })}
                      className="input py-1.5"
                    />
                  </div>
                ))}
              </fieldset>
            </div>
            <div className="flex justify-end gap-2 md:col-span-2">
              <button type="button" className="btn-ghost" onClick={() => setEditing(null)}>
                {t.common.cancel}
              </button>
              <button className="btn-primary" disabled={busy}>
                {busy ? t.common.saving : t.common.save}
              </button>
            </div>
          </form>
        )}
      </Modal>
    </>
  );
}
