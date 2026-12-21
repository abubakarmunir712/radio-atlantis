"use client";

import { useState } from "react";
import { useT } from "@/i18n/client";
import { api, ApiError, fieldErrors } from "@/lib/client/api";

export function ContactForm() {
  const t = useT();
  const c = t.contact;
  const [state, setState] = useState<"idle" | "sending" | "sent">("idle");
  const [error, setError] = useState("");
  const [errors, setErrors] = useState<Record<string, string>>({});

  async function onSubmit(e: React.FormEvent<HTMLFormElement>) {
    e.preventDefault();
    const formEl = e.currentTarget;
    const f = Object.fromEntries(new FormData(formEl));
    setState("sending");
    setError("");
    setErrors({});
    try {
      await api("/api/contact", { body: f });
      formEl.reset();
      setState("sent");
    } catch (err) {
      setState("idle");
      setErrors(fieldErrors(err));
      setError(err instanceof ApiError && err.status === 429 ? c.rateLimited : err instanceof ApiError && err.status === 422 ? c.invalid : t.common.unknownError);
    }
  }

  if (state === "sent") {
    return (
      <div role="status" className="text-center">
        <p className="display text-4xl">{c.success}</p>
        <button type="button" className="btn-ghost mt-4" onClick={() => setState("idle")}>
          {c.send}
        </button>
      </div>
    );
  }

  const field = (name: string, label: string, props: React.InputHTMLAttributes<HTMLInputElement> = {}) => (
    <div>
      <label htmlFor={`c-${name}`} className="label">
        {label}
      </label>
      <input id={`c-${name}`} name={name} className="input" aria-invalid={!!errors[name]} aria-describedby={errors[name] ? `c-${name}-err` : undefined} {...props} />
      {errors[name] && (
        <p id={`c-${name}-err`} className="mt-1 text-xs text-danger">
          {errors[name]}
        </p>
      )}
    </div>
  );

  return (
    <form onSubmit={onSubmit} className="space-y-4" noValidate>
      <div className="grid gap-4 sm:grid-cols-2">
        {field("name", c.name, { required: true, maxLength: 120, autoComplete: "name" })}
        {field("email", c.email, { required: true, type: "email", maxLength: 200, autoComplete: "email" })}
      </div>
      {field("subject", `${c.subject} (${t.common.optional})`, { maxLength: 200 })}
      <div>
        <label htmlFor="c-message" className="label">
          {c.message}
        </label>
        <textarea id="c-message" name="message" required minLength={5} maxLength={5000} rows={6} className="input" aria-invalid={!!errors.message} />
        {errors.message && <p className="mt-1 text-xs text-danger">{errors.message}</p>}
      </div>
      {/* Honeypot: hidden from people and assistive tech; bots tend to fill it. */}
      <div className="absolute -left-[9999px] h-px w-px overflow-hidden" aria-hidden="true">
        <label htmlFor="c-website">{c.honeypot}</label>
        <input id="c-website" name="website" type="text" tabIndex={-1} autoComplete="off" />
      </div>
      {error && (
        <p role="alert" className="text-sm text-danger">
          {error}
        </p>
      )}
      <button className="btn-primary" disabled={state === "sending"}>
        {state === "sending" ? c.sending : c.send}
      </button>
    </form>
  );
}
