"use client";

import { useState, useTransition } from "react";
import Link from "next/link";
import type { SurveyDraft } from "@/lib/survey-editor";
import { saveSurveyAction } from "../../actions";

// Local editing state: every row gets a client-only key so React keeps inputs stable while reordering.
type OptionRow = { key: string; id?: number; label: string };
type QuestionRow = { key: string; id?: number; text: string; options: OptionRow[] };

let nextKey = 0;
const newKey = () => `k${nextKey++}`;
const toRows = (d: SurveyDraft): QuestionRow[] =>
  d.questions.map((q) => ({
    key: newKey(),
    id: q.id,
    text: q.text,
    options: q.options.map((o) => ({ key: newKey(), id: o.id, label: o.label })),
  }));
const blankQuestion = (labels: string[] = ["", ""]): QuestionRow => ({
  key: newKey(),
  text: "",
  options: labels.map((label) => ({ key: newKey(), label })),
});

function slugify(s: string): string {
  return s
    .toLowerCase()
    .normalize("NFD")
    .replace(/[̀-ͯ]/g, "")
    .replace(/[^a-z0-9]+/g, "-")
    .replace(/^-+|-+$/g, "")
    .slice(0, 60);
}

function move<T>(list: T[], from: number, to: number): T[] {
  if (to < 0 || to >= list.length) return list;
  const copy = [...list];
  const [item] = copy.splice(from, 1);
  copy.splice(to, 0, item);
  return copy;
}

export function SurveyEditor({
  surveyId,
  initial,
  locked,
  people,
}: {
  surveyId: number | null;
  initial: SurveyDraft;
  /** Survey has votes: structure can't change, only text and order. */
  locked: boolean;
  /** Names from the voter list, for "Fill with people". */
  people: string[];
}) {
  const [title, setTitle] = useState(initial.title);
  const [slug, setSlug] = useState(initial.slug);
  const [slugTouched, setSlugTouched] = useState(surveyId !== null);
  const [description, setDescription] = useState(initial.description);
  const [questions, setQuestions] = useState<QuestionRow[]>(() =>
    initial.questions.length ? toRows(initial) : [blankQuestion()],
  );
  const [error, setError] = useState<string | null>(null);
  const [pending, startTransition] = useTransition();

  const updateQuestion = (qi: number, fn: (q: QuestionRow) => QuestionRow) =>
    setQuestions((qs) => qs.map((q, i) => (i === qi ? fn(q) : q)));

  function save() {
    setError(null);
    const draft: SurveyDraft = {
      title,
      slug,
      description,
      questions: questions.map((q) => ({
        id: q.id,
        text: q.text,
        options: q.options.map((o) => ({ id: o.id, label: o.label })),
      })),
    };
    startTransition(async () => {
      // Redirects to the survey page on success; returns only on error.
      const result = await saveSurveyAction(surveyId, draft);
      if (result?.error) setError(result.error);
    });
  }

  const input = "w-full rounded-lg border border-zinc-300 px-3 py-2 focus:border-indigo-500 focus:outline-none";
  const small =
    "rounded-md px-2 py-1 text-sm text-zinc-500 hover:bg-zinc-100 hover:text-zinc-900 disabled:cursor-not-allowed disabled:opacity-30 disabled:hover:bg-transparent";

  return (
    <div className="space-y-8">
      {locked && (
        <p className="rounded-lg bg-amber-50 px-4 py-3 text-sm text-amber-900">
          This survey already has votes, so questions and options can&apos;t be added or removed (that would
          break the results). You can still fix wording and change the order.
        </p>
      )}

      <section className="space-y-4 rounded-2xl border border-zinc-200 bg-white p-5">
        <label className="block">
          <span className="text-sm font-medium">Title</span>
          <input
            className={input}
            value={title}
            placeholder="Office Awards 2026"
            onChange={(e) => {
              setTitle(e.target.value);
              if (!slugTouched) setSlug(slugify(e.target.value));
            }}
          />
        </label>
        <label className="block">
          <span className="text-sm font-medium">Link</span>
          <div className="flex items-center gap-1">
            <span className="text-zinc-500">/s/</span>
            <input
              className={input}
              value={slug}
              placeholder="office-awards"
              onChange={(e) => {
                setSlugTouched(true);
                setSlug(e.target.value.toLowerCase().replace(/[^a-z0-9-]/g, "-"));
              }}
            />
          </div>
          {surveyId !== null && (
            <span className="mt-1 block text-xs text-zinc-500">
              Changing it breaks links you&apos;ve already shared.
            </span>
          )}
        </label>
        <label className="block">
          <span className="text-sm font-medium">Description (optional)</span>
          <textarea
            className={input}
            rows={2}
            value={description}
            placeholder="Shown to voters under the title."
            onChange={(e) => setDescription(e.target.value)}
          />
        </label>
      </section>

      <section className="space-y-4">
        <h2 className="text-lg font-semibold">Questions</h2>
        {questions.map((q, qi) => (
          <div key={q.key} className="rounded-2xl border border-zinc-200 bg-white p-5">
            <div className="flex items-center gap-2">
              <span className="font-semibold text-zinc-400">{qi + 1}.</span>
              <input
                className={input}
                value={q.text}
                placeholder="Who is the biggest coffee drinker?"
                onChange={(e) => updateQuestion(qi, (x) => ({ ...x, text: e.target.value }))}
              />
              <button type="button" className={small} disabled={qi === 0} title="Move up"
                onClick={() => setQuestions((qs) => move(qs, qi, qi - 1))}>↑</button>
              <button type="button" className={small} disabled={qi === questions.length - 1} title="Move down"
                onClick={() => setQuestions((qs) => move(qs, qi, qi + 1))}>↓</button>
              <button type="button" className={small} disabled={locked || questions.length === 1} title="Delete question"
                onClick={() => setQuestions((qs) => qs.filter((_, i) => i !== qi))}>✕</button>
            </div>

            <ul className="mt-3 space-y-2 pl-6">
              {q.options.map((o, oi) => (
                <li key={o.key} className="flex items-center gap-2">
                  <span className="h-3 w-3 shrink-0 rounded-full border-2 border-zinc-300" />
                  <input
                    className={`${input} py-1.5`}
                    value={o.label}
                    placeholder={`Option ${oi + 1}`}
                    onChange={(e) =>
                      updateQuestion(qi, (x) => ({
                        ...x,
                        options: x.options.map((y, j) => (j === oi ? { ...y, label: e.target.value } : y)),
                      }))
                    }
                  />
                  <button type="button" className={small} disabled={oi === 0} title="Move up"
                    onClick={() => updateQuestion(qi, (x) => ({ ...x, options: move(x.options, oi, oi - 1) }))}>↑</button>
                  <button type="button" className={small} disabled={oi === q.options.length - 1} title="Move down"
                    onClick={() => updateQuestion(qi, (x) => ({ ...x, options: move(x.options, oi, oi + 1) }))}>↓</button>
                  <button type="button" className={small} disabled={locked || q.options.length <= 2} title="Delete option"
                    onClick={() => updateQuestion(qi, (x) => ({ ...x, options: x.options.filter((_, j) => j !== oi) }))}>✕</button>
                </li>
              ))}
            </ul>

            {!locked && (
              <div className="mt-3 flex flex-wrap gap-1 pl-6">
                <button type="button" className={small}
                  onClick={() => updateQuestion(qi, (x) => ({ ...x, options: [...x.options, { key: newKey(), label: "" }] }))}>
                  + Add option
                </button>
                {people.length > 0 && (
                  <button type="button" className={small} title="Use the names from the voter list as options"
                    onClick={() =>
                      updateQuestion(qi, (x) => {
                        const kept = x.options.filter((o) => o.label.trim());
                        const have = new Set(kept.map((o) => o.label.trim().toLowerCase()));
                        const added = people.filter((p) => !have.has(p.toLowerCase())).map((label) => ({ key: newKey(), label }));
                        return { ...x, options: [...kept, ...added] };
                      })
                    }>
                    Fill with people ({people.length})
                  </button>
                )}
                {qi > 0 && (
                  <button type="button" className={small}
                    onClick={() =>
                      updateQuestion(qi, (x) => ({
                        ...x,
                        options: questions[qi - 1].options.map((o) => ({ key: newKey(), label: o.label })),
                      }))
                    }>
                    Same options as previous question
                  </button>
                )}
              </div>
            )}
          </div>
        ))}

        {!locked && (
          <button
            type="button"
            className="w-full rounded-2xl border-2 border-dashed border-zinc-300 py-3 text-sm font-medium text-zinc-500 hover:border-zinc-400 hover:text-zinc-700"
            onClick={() =>
              // New questions reuse the last question's options: most "who is the most…" surveys share them.
              setQuestions((qs) => [...qs, blankQuestion(qs.at(-1)?.options.map((o) => o.label) ?? ["", ""])])
            }
          >
            + Add question
          </button>
        )}
      </section>

      {error && (
        <p role="alert" className="rounded-lg bg-red-50 px-3 py-2 text-red-700">
          {error}
        </p>
      )}

      <div className="flex items-center gap-3">
        <button
          type="button"
          onClick={save}
          disabled={pending}
          className="rounded-xl bg-indigo-600 px-6 py-2.5 font-semibold text-white hover:bg-indigo-700 disabled:opacity-60"
        >
          {pending ? "Saving…" : surveyId === null ? "Create survey" : "Save changes"}
        </button>
        <Link href={surveyId === null ? "/admin" : `/admin/surveys/${surveyId}`} className="text-sm text-zinc-500 hover:underline">
          Cancel
        </Link>
      </div>
    </div>
  );
}
