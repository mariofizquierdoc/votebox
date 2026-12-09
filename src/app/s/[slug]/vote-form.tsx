"use client";

import { useActionState } from "react";
import type { Question } from "@/lib/data";
import { vote, type VoteState } from "./actions";

export function VoteForm({ slug, questions }: { slug: string; questions: Question[] }) {
  const [state, formAction, pending] = useActionState<VoteState, FormData>(vote, { status: "idle" });

  if (state.status === "done") {
    return (
      <div className="mt-8 rounded-2xl bg-emerald-50 p-6 text-emerald-900">
        <p className="text-xl font-semibold">Thanks, your vote is in! 🎉</p>
        <p className="mt-1">Results will be revealed by the organizer.</p>
      </div>
    );
  }

  return (
    <form action={formAction} className="mt-8 space-y-8">
      <input type="hidden" name="slug" value={slug} />

      <label className="block">
        <span className="font-medium">Your work email</span>
        <input
          type="email"
          name="email"
          required
          autoComplete="email"
          className="mt-1 w-full rounded-lg border border-zinc-300 px-3 py-2 focus:border-indigo-500 focus:outline-none"
        />
        <span className="mt-1 block text-sm text-zinc-500">
          Used only to make sure everyone votes once. Nobody sees what you picked.
        </span>
      </label>

      {questions.map((q, i) => (
        <fieldset key={q.id} className="rounded-2xl border border-zinc-200 p-5">
          <legend className="px-1 text-lg font-semibold">
            {i + 1}. {q.text}
          </legend>
          <div className="mt-2 grid gap-2">
            {q.options.map((o) => (
              <label
                key={o.id}
                className="flex cursor-pointer items-center gap-3 rounded-lg border border-zinc-200 px-3 py-2 has-[:checked]:border-indigo-500 has-[:checked]:bg-indigo-50"
              >
                <input type="radio" name={`q_${q.id}`} value={o.id} required className="accent-indigo-600" />
                {o.label}
              </label>
            ))}
          </div>
        </fieldset>
      ))}

      {state.status === "error" && (
        <p role="alert" className="rounded-lg bg-red-50 px-3 py-2 text-red-700">
          {state.error}
        </p>
      )}

      <button
        type="submit"
        disabled={pending}
        className="w-full rounded-xl bg-indigo-600 py-3 font-semibold text-white hover:bg-indigo-700 disabled:opacity-60"
      >
        {pending ? "Submitting…" : "Submit vote"}
      </button>
    </form>
  );
}
