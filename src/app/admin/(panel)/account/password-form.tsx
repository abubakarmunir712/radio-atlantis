"use client";

import { useState } from "react";
import { Field } from "@/components/admin/ui";
import { useToast } from "@/components/admin/toast";
import { useT } from "@/i18n/client";
import { api, ApiError } from "@/lib/client/api";

export function PasswordForm() {
  const t = useT();
  const toast = useToast();
  const [error, setError] = useState("");
  const [busy, setBusy] = useState(false);

  async function onSubmit(e: React.FormEvent<HTMLFormElement>) {
    e.preventDefault();
    const formEl = e.currentTarget;
    const f = new FormData(formEl);
    setError("");
    if (f.get("newPassword") !== f.get("confirm")) return setError(t.admin.account.mismatch);
    if (String(f.get("newPassword")).length < 10) return setError(t.admin.account.hint);
    setBusy(true);
    try {
      await api("/api/admin/account/password", {
        body: { currentPassword: f.get("currentPassword"), newPassword: f.get("newPassword") },
      });
      formEl.reset();
      toast(t.admin.account.changed);
    } catch (err) {
      setError(
        err instanceof ApiError && err.message === "wrong_current_password" ? t.admin.account.wrongCurrent : t.common.unknownError,
      );
    } finally {
      setBusy(false);
    }
  }

  return (
    <form onSubmit={onSubmit} className="space-y-4">
      <Field id="currentPassword" label={t.admin.account.current}>
        <input id="currentPassword" name="currentPassword" type="password" autoComplete="current-password" required className="input" />
      </Field>
      <Field id="newPassword" label={t.admin.account.new} hint={t.admin.account.hint}>
        <input id="newPassword" name="newPassword" type="password" autoComplete="new-password" minLength={10} required className="input" />
      </Field>
      <Field id="confirm" label={t.admin.account.confirm}>
        <input id="confirm" name="confirm" type="password" autoComplete="new-password" required className="input" />
      </Field>
      {error && (
        <p role="alert" className="text-sm text-danger">
          {error}
        </p>
      )}
      <button className="btn-primary" disabled={busy}>
        {busy ? t.common.saving : t.admin.account.changePassword}
      </button>
    </form>
  );
}
