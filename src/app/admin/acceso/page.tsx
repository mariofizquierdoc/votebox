"use client";

import { useActionState } from "react";
import { t } from "@/i18n";
import { fieldValidity } from "@/i18n/validation";
import { login } from "../actions";

const passwordValidity = fieldValidity({ valueMissing: t.validation.passwordMissing });

export default function LoginPage() {
  const [error, formAction, pending] = useActionState(login, null);
  return (
    <main className="mx-auto w-full max-w-sm px-4 py-24">
      <h1 className="text-2xl font-bold text-vb-heading">{t.admin.login.title}</h1>
      <form action={formAction} className="mt-6 space-y-4">
        <input
          type="password"
          name="password"
          placeholder={t.admin.login.password}
          aria-label={t.admin.login.password}
          required
          {...passwordValidity}
          autoFocus
          className="w-full rounded-lg border border-vb-border px-3 py-2"
        />
        {error && <p className="text-sm text-red-600">{error}</p>}
        <button
          disabled={pending}
          className="w-full rounded-lg bg-vb-primary py-2 font-semibold text-vb-on-primary hover:bg-vb-primary-hover disabled:opacity-60"
        >
          {t.admin.login.submit}
        </button>
      </form>
    </main>
  );
}
