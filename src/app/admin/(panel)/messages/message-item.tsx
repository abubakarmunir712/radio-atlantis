"use client";

import { useRouter } from "next/navigation";
import { useState } from "react";
import { Icon } from "@/components/icons";
import { formatDate } from "@/i18n/dictionary";
import { useLocale, useT } from "@/i18n/client";
import { api } from "@/lib/client/api";

type Msg = { id: number; name: string; email: string; subject: string; message: string; read: boolean; createdAt: number };

export function MessageItem({ msg }: { msg: Msg }) {
  const t = useT();
  const locale = useLocale();
  const m = t.admin.messages;
  const router = useRouter();
  const [open, setOpen] = useState(!msg.read);
  const [busy, setBusy] = useState(false);

  async function setRead(read: boolean) {
    setBusy(true);
    await api(`/api/admin/messages/${msg.id}`, { method: "PATCH", body: { read } }).catch(() => {});
    setBusy(false);
    router.refresh();
  }

  async function remove() {
    if (!confirm(m.deleteConfirm)) return;
    await api(`/api/admin/messages/${msg.id}`, { method: "DELETE" });
    router.refresh();
  }

  return (
    <li id={`m${msg.id}`} className={`card overflow-hidden ${msg.read ? "" : "border-brand/50"}`}>
      <button type="button" onClick={() => setOpen((o) => !o)} aria-expanded={open} className="flex w-full items-start gap-3 p-4 text-left">
        {!msg.read && <span className="mt-2 size-2 shrink-0 rounded-full bg-brand" aria-label={m.unread} />}
        <div className="min-w-0 flex-1">
          <p className={msg.read ? "" : "font-semibold"}>
            {msg.name} <span className="text-sm font-normal text-muted">&lt;{msg.email}&gt;</span>
          </p>
          <p className="truncate text-sm text-muted">{msg.subject || msg.message}</p>
        </div>
        <time className="shrink-0 text-xs text-muted" dateTime={new Date(msg.createdAt).toISOString()}>
          {formatDate(msg.createdAt, locale, { dateStyle: "medium", timeStyle: "short" })}
        </time>
      </button>
      {open && (
        <div className="border-t border-border p-4">
          {msg.subject && <p className="mb-2 font-medium">{msg.subject}</p>}
          <p className="text-sm whitespace-pre-wrap">{msg.message}</p>
          <div className="mt-4 flex flex-wrap gap-2">
            <a className="btn-primary" href={`mailto:${encodeURIComponent(msg.email)}?subject=${encodeURIComponent(`Re: ${msg.subject || ""}`)}`}>
              <Icon name="mail" className="size-4" />
              {m.reply}
            </a>
            <button type="button" className="btn-ghost" disabled={busy} onClick={() => setRead(!msg.read)}>
              {msg.read ? m.markUnread : m.markRead}
            </button>
            <button type="button" className="btn-ghost text-danger" onClick={remove}>
              <Icon name="trash" className="size-4" />
              {t.common.delete}
            </button>
          </div>
        </div>
      )}
    </li>
  );
}
