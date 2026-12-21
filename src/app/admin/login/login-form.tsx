"use client";

import { useState } from "react";
import { fmt } from "@/i18n/dictionary";
import { useT } from "@/i18n/client";
import { api, ApiError } from "@/lib/client/api";

export function LoginForm({ next }: { next: string }) {
  const t = useT();
  const [error, setError] = useState("");
  const [busy, setBusy] = useState(false);

  async function onSubmit(e: React.FormEvent<HTMLFormElement>) {
    e.preventDefault();
    const form = new FormData(e.currentTarget);
    setBusy(true);
    setError("");
    try {
      await api("/api/auth/login", { body: { email: form.get("email"), password: form.get("password") } });
      // Full navigation so the new cookie is used for the server render.
      window.location.assign(next);
    } catch (err) {
      setBusy(false);
      if (err instanceof ApiError && err.status === 429) {
        setError(fmt(t.admin.login.rateLimited, { sec: Number(err.data?.retryAfter ?? 60) }));
      } else if (err instanceof ApiError && err.status === 401) {
        setError(t.admin.login.invalid);
      } else {
        setError(t.common.unknownError);
      }
    }
  }

  return (
    <form onSubmit={onSubmit} className="space-y-4" noValidate>
      <div>
        <label htmlFor="email" className="label">
          {t.admin.login.email}
        </label>
        <input id="email" name="email" type="email" autoComplete="username" required className="input" />
      </div>
      <div>
        <label htmlFor="password" className="label">
          {t.admin.login.password}
        </label>
        <input
          id="password"
          name="password"
          type="password"
          autoComplete="current-password"
          required
          className="input"
        />
      </div>
      {error && (
        <p role="alert" className="text-sm text-danger">
          {error}
        </p>
      )}
      <button type="submit" className="btn-primary w-full" disabled={busy}>
        {busy ? t.admin.login.submitting : t.admin.login.submit}
      </button>
    </form>
  );
}
