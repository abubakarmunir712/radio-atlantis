import type { Metadata } from "next";
import Link from "next/link";
import { desc, eq } from "drizzle-orm";
import { db, schema } from "@/db";
import { getT } from "@/i18n/server";
import { EmptyState, PageHeader } from "@/components/admin/ui";
import { MessageItem } from "./message-item";

export async function generateMetadata(): Promise<Metadata> {
  const t = await getT();
  return { title: t.admin.messages.title };
}

export default async function MessagesPage({ searchParams }: PageProps<"/admin/messages">) {
  const t = await getT();
  const unreadOnly = (await searchParams).filter === "unread";
  const q = db().select().from(schema.contactMessages);
  const rows = (unreadOnly ? q.where(eq(schema.contactMessages.read, false)) : q).orderBy(desc(schema.contactMessages.createdAt)).limit(200).all();
  const m = t.admin.messages;
  return (
    <>
      <PageHeader title={m.title} />
      <nav className="mb-4 flex gap-1" aria-label={m.title}>
        {[
          { href: "/admin/messages", label: m.all, active: !unreadOnly },
          { href: "/admin/messages?filter=unread", label: m.unread, active: unreadOnly },
        ].map((f) => (
          <Link key={f.href} href={f.href} aria-current={f.active ? "page" : undefined} className={`rounded-full px-3 py-1.5 text-sm ${f.active ? "bg-surface-2 font-semibold" : "text-muted hover:text-fg"}`}>
            {f.label}
          </Link>
        ))}
      </nav>
      {rows.length === 0 ? (
        <EmptyState icon="inbox" text={m.empty} />
      ) : (
        <ul className="space-y-3">
          {rows.map((r) => (
            <MessageItem key={r.id} msg={{ id: r.id, name: r.name, email: r.email, subject: r.subject, message: r.message, read: r.read, createdAt: r.createdAt.getTime() }} />
          ))}
        </ul>
      )}
    </>
  );
}
