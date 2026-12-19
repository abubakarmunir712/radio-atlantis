"use client";

import { useRouter } from "next/navigation";
import { useState } from "react";
import { Modal } from "@/components/admin/modal";
import { useToast } from "@/components/admin/toast";
import { EmptyState, Field } from "@/components/admin/ui";
import { Icon } from "@/components/icons";
import { fmt, t } from "@/i18n/dictionary";
import { api, fieldErrors } from "@/lib/client/api";
import { overlaps, toMinutes } from "@/lib/schedule";

export type ShowRow = {
  id: number;
  day: number;
  startTime: string;
  endTime: string;
  name: string;
  description: string;
  djId: number | null;
  djName: string | null;
};

type Draft = Omit<ShowRow, "id" | "djName"> & { id?: number };

const s = t.admin.schedule;
const blank: Draft = { day: 0, startTime: "20:00", endTime: "22:00", name: "", description: "", djId: null };

export function ScheduleManager({ shows, djs, timezone }: { shows: ShowRow[]; djs: { id: number; name: string }[]; timezone: string }) {
  const router = useRouter();
  const toast = useToast();
  const [editing, setEditing] = useState<Draft | null>(null);
  const [errors, setErrors] = useState<Record<string, string>>({});
  const [busy, setBusy] = useState(false);

  async function save(e: React.FormEvent) {
    e.preventDefault();
    if (!editing) return;
    setBusy(true);
    setErrors({});
    try {
      const { id, ...body } = editing;
      await api(id ? `/api/admin/shows/${id}` : "/api/admin/shows", { method: id ? "PUT" : "POST", body });
      toast(t.common.saved);
      setEditing(null);
      router.refresh();
    } catch (err) {
      setErrors(fieldErrors(err));
    } finally {
      setBusy(false);
    }
  }

  async function remove(show: ShowRow) {
    if (!confirm(fmt(s.deleteConfirm, { name: show.name }))) return;
    await api(`/api/admin/shows/${show.id}`, { method: "DELETE" });
    router.refresh();
  }

  const clash = editing ? overlaps(shows, editing) : [];
  const overnight = editing && toMinutes(editing.endTime) <= toMinutes(editing.startTime);

  return (
    <>
      <div className="mb-4 flex flex-wrap items-center justify-between gap-3">
        <p className="text-sm text-muted">{fmt(s.timezoneNote, { tz: timezone })}</p>
        <button type="button" className="btn-primary" onClick={() => setEditing({ ...blank })}>
          <Icon name="plus" className="size-4" />
          {s.add}
        </button>
      </div>

      {shows.length === 0 ? (
        <EmptyState icon="calendar" text={s.empty} />
      ) : (
        <div className="grid gap-4 md:grid-cols-2 xl:grid-cols-3">
          {t.schedule.days.map((dayName, day) => {
            const list = shows.filter((x) => x.day === day);
            return (
              <section key={day} className="card p-4">
                <div className="mb-2 flex items-center justify-between">
                  <h2 className="font-semibold">{dayName}</h2>
                  <button type="button" className="text-xs text-muted hover:text-fg" onClick={() => setEditing({ ...blank, day })}>
                    + {s.add}
                  </button>
                </div>
                {list.length === 0 ? (
                  <p className="text-sm text-muted">{t.schedule.dayEmpty}</p>
                ) : (
                  <ul className="space-y-2">
                    {list.map((show) => (
                      <li key={show.id} className="flex items-start gap-3 rounded-lg bg-surface-2 p-2.5">
                        <span className="w-24 shrink-0 font-mono text-xs text-muted tabular-nums">
                          {show.startTime}–{show.endTime}
                        </span>
                        <div className="min-w-0 flex-1">
                          <p className="truncate text-sm font-medium">{show.name}</p>
                          {show.djName && <p className="truncate text-xs text-muted">{show.djName}</p>}
                        </div>
                        <div className="flex shrink-0 gap-1">
                          <button type="button" className="rounded-full p-1 text-muted hover:bg-bg hover:text-fg" aria-label={`${t.common.edit} ${show.name}`} onClick={() => setEditing({ ...show })}>
                            <Icon name="pen" className="size-4" />
                          </button>
                          <button
                            type="button"
                            className="rounded-full p-1 text-muted hover:bg-bg hover:text-fg"
                            aria-label={`${s.duplicate} ${show.name}`}
                            title={s.duplicate}
                            onClick={() => setEditing({ ...show, id: undefined, day: (show.day + 1) % 7 })}
                          >
                            <Icon name="copy" className="size-4" />
                          </button>
                          <button type="button" className="rounded-full p-1 text-muted hover:bg-bg hover:text-danger" aria-label={`${t.common.delete} ${show.name}`} onClick={() => remove(show)}>
                            <Icon name="trash" className="size-4" />
                          </button>
                        </div>
                      </li>
                    ))}
                  </ul>
                )}
              </section>
            );
          })}
        </div>
      )}

      <Modal open={!!editing} onClose={() => setEditing(null)} title={editing?.id ? s.edit : s.add}>
        {editing && (
          <form onSubmit={save} className="space-y-4">
            <Field id="show-name" label={s.name} error={errors.name}>
              <input id="show-name" required maxLength={120} value={editing.name} onChange={(e) => setEditing({ ...editing, name: e.target.value })} className="input" />
            </Field>
            <div className="grid grid-cols-3 gap-3">
              <Field id="show-day" label={s.day}>
                <select id="show-day" value={editing.day} onChange={(e) => setEditing({ ...editing, day: Number(e.target.value) })} className="input">
                  {t.schedule.days.map((d, i) => (
                    <option key={d} value={i}>
                      {d}
                    </option>
                  ))}
                </select>
              </Field>
              <Field id="show-start" label={s.start} error={errors.startTime}>
                <input id="show-start" type="time" required value={editing.startTime} onChange={(e) => setEditing({ ...editing, startTime: e.target.value })} className="input" />
              </Field>
              <Field id="show-end" label={s.end} error={errors.endTime}>
                <input id="show-end" type="time" required value={editing.endTime} onChange={(e) => setEditing({ ...editing, endTime: e.target.value })} className="input" />
              </Field>
            </div>
            {overnight && <p className="hint">{s.overnight}</p>}
            {clash.length > 0 && (
              <p role="alert" className="rounded-xl bg-brand/15 p-3 text-sm text-fg">
                {clash.map((c) => fmt(s.overlaps, { name: c.name })).join(" · ")}
              </p>
            )}
            <Field id="show-dj" label={s.dj}>
              <select id="show-dj" value={editing.djId ?? ""} onChange={(e) => setEditing({ ...editing, djId: e.target.value ? Number(e.target.value) : null })} className="input">
                <option value="">{s.noDj}</option>
                {djs.map((d) => (
                  <option key={d.id} value={d.id}>
                    {d.name}
                  </option>
                ))}
              </select>
            </Field>
            <Field id="show-desc" label={s.description}>
              <textarea id="show-desc" rows={3} maxLength={1000} value={editing.description} onChange={(e) => setEditing({ ...editing, description: e.target.value })} className="input" />
            </Field>
            <div className="flex justify-end gap-2">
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
