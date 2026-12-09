"use client";

import { useActionState } from "react";
import { login } from "../actions";

export default function LoginPage() {
  const [error, formAction, pending] = useActionState(login, null);
  return (
    <main className="mx-auto w-full max-w-sm px-4 py-24">
      <h1 className="text-2xl font-bold">votebox admin</h1>
      <form action={formAction} className="mt-6 space-y-4">
        <input
          type="password"
          name="password"
          placeholder="Password"
          required
          autoFocus
          className="w-full rounded-lg border border-zinc-300 px-3 py-2"
        />
        {error && <p className="text-sm text-red-600">{error}</p>}
        <button
          disabled={pending}
          className="w-full rounded-lg bg-zinc-900 py-2 font-semibold text-white disabled:opacity-60"
        >
          Sign in
        </button>
      </form>
    </main>
  );
}
