import type { Metadata } from "next";
import { redirect } from "next/navigation";
import { count } from "drizzle-orm";
import { db, schema } from "@/db";
import { getT } from "@/i18n/server";
import { getSessionUser } from "@/lib/auth/session";
import { getSettings } from "@/lib/settings";
import { LoginForm } from "./login-form";

export async function generateMetadata(): Promise<Metadata> {
  const t = await getT();
  return { title: t.admin.login.title, robots: { index: false } };
}

function safeNext(next: unknown): string {
  return typeof next === "string" && next.startsWith("/admin") && !next.startsWith("//") ? next : "/admin";
}

export default async function LoginPage({ searchParams }: PageProps<"/admin/login">) {
  const t = await getT();
  const { next } = await searchParams;
  if (await getSessionUser()) redirect(safeNext(next));
  const [{ n }] = db().select({ n: count() }).from(schema.users).all();
  const s = getSettings();

  return (
    <main className="grid min-h-dvh place-items-center px-4">
      <div className="card w-full max-w-sm p-6 sm:p-8">
        <p className="text-sm text-muted">{s.stationName}</p>
        <h1 className="mb-6 text-2xl font-bold">{t.admin.login.title}</h1>
        {n === 0 ? (
          <p role="alert" className="rounded-xl bg-brand/15 p-3 text-sm text-fg">
            {t.admin.login.noAdmin}
          </p>
        ) : (
          <LoginForm next={safeNext(next)} />
        )}
      </div>
    </main>
  );
}
