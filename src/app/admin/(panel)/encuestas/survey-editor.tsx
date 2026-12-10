"use client";

import { useState, useTransition } from "react";
import Link from "next/link";
import type { SurveyDraft } from "@/lib/survey-editor";
import { routes } from "@/lib/routes";
import { CLOSING_MESSAGE_MAX, QUESTION_DESCRIPTION_MAX } from "@/lib/limits";
import { t } from "@/i18n";
import { THEMES, THEME_IDS, type ThemeId } from "@/themes";

const m = t.admin.editor;
import { saveSurveyAction } from "../../actions";

// Local editing state: every row gets a client-only key so React keeps inputs stable while reordering.
type OptionRow = { key: string; id?: number; label: string };
type QuestionRow = { key: string; id?: number; text: string; description: string; options: OptionRow[] };

let nextKey = 0;
const newKey = () => `k${nextKey++}`;
const toRows = (d: SurveyDraft): QuestionRow[] =>
  d.questions.map((q) => ({
    key: newKey(),
    id: q.id,
    text: q.text,
    description: q.description,
    options: q.options.map((o) => ({ key: newKey(), id: o.id, label: o.label })),
  }));
const blankQuestion = (labels: string[] = ["", ""]): QuestionRow => ({
  key: newKey(),
  text: "",
  description: "",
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
  const [closingMessage, setClosingMessage] = useState(initial.closingMessage);
  const [theme, setTheme] = useState<ThemeId>(initial.theme);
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
      closingMessage,
      theme,
      questions: questions.map((q) => ({
        id: q.id,
        text: q.text,
        description: q.description,
        options: q.options.map((o) => ({ id: o.id, label: o.label })),
      })),
    };
    startTransition(async () => {
      // Redirects to the survey page on success; returns only on error.
      const result = await saveSurveyAction(surveyId, draft);
      if (result?.error) setError(result.error);
    });
  }

  const input = "w-full rounded-lg border border-vb-border px-3 py-2 focus:border-vb-primary focus:outline-none";
  const small =
    "rounded-md px-2 py-1 text-sm text-vb-muted hover:bg-vb-option-hover hover:text-vb-heading disabled:cursor-not-allowed disabled:opacity-30 disabled:hover:bg-transparent";

  return (
    <div className="space-y-8">
      {locked && (
        <p className="rounded-lg bg-amber-50 px-4 py-3 text-sm text-amber-900">
          {m.lockedBanner}
        </p>
      )}

      <section className="space-y-4 rounded-2xl border border-vb-border bg-white p-5">
        <label className="block">
          <span className="text-sm font-medium">{m.title}</span>
          <input
            className={input}
            value={title}
            placeholder={m.titlePlaceholder}
            onChange={(e) => {
              setTitle(e.target.value);
              if (!slugTouched) setSlug(slugify(e.target.value));
            }}
          />
        </label>
        <label className="block">
          <span className="text-sm font-medium">{m.link}</span>
          <div className="flex items-center gap-1">
            <span className="text-vb-muted">{routes.vote("")}</span>
            <input
              className={input}
              value={slug}
              placeholder={m.slugPlaceholder}
              onChange={(e) => {
                setSlugTouched(true);
                setSlug(e.target.value.toLowerCase().replace(/[^a-z0-9-]/g, "-"));
              }}
            />
          </div>
          {surveyId !== null && (
            <span className="mt-1 block text-xs text-vb-muted">
              {m.linkWarning}
            </span>
          )}
        </label>
        <label className="block">
          <span className="text-sm font-medium">{m.description}</span>
          <textarea
            className={input}
            rows={2}
            value={description}
            placeholder={m.descriptionPlaceholder}
            onChange={(e) => setDescription(e.target.value)}
          />
        </label>
        <label className="block">
          <span className="text-sm font-medium">{m.closingMessage}</span>
          <textarea
            className={input}
            rows={4}
            maxLength={CLOSING_MESSAGE_MAX}
            value={closingMessage}
            placeholder={m.closingMessagePlaceholder}
            onChange={(e) => setClosingMessage(e.target.value)}
          />
          <span className="mt-1 flex justify-between gap-3 text-xs text-vb-muted">
            <span>{m.closingMessageHint}</span>
            <span className="tabular-nums">{m.charCount(closingMessage.length, CLOSING_MESSAGE_MAX)}</span>
          </span>
        </label>
        <fieldset>
          <legend className="text-sm font-medium">{m.theme}</legend>
          <p className="text-xs text-vb-muted">{m.themeHint}</p>
          <div className="mt-2 grid gap-3 sm:grid-cols-2">
            {THEME_IDS.map((id) => (
              <label
                key={id}
                className={`flex cursor-pointer items-center gap-3 rounded-xl border-2 px-4 py-3 has-focus-visible:ring-2 has-focus-visible:ring-vb-accent ${
                  theme === id ? "border-vb-primary bg-vb-option-hover" : "border-vb-border hover:border-vb-primary"
                }`}
              >
                <input
                  type="radio"
                  name="theme"
                  value={id}
                  checked={theme === id}
                  onChange={() => setTheme(id)}
                  className="sr-only"
                />
                <span className="flex -space-x-1" aria-hidden="true">
                  {THEMES[id].swatches.map((c) => (
                    <span key={c} className="h-6 w-6 rounded-full border border-black/15" style={{ background: c }} />
                  ))}
                </span>
                <span className="font-medium">{THEMES[id].label}</span>
              </label>
            ))}
          </div>
        </fieldset>
      </section>

      <section className="space-y-4">
        <h2 className="text-lg font-semibold">{m.questions}</h2>
        {questions.map((q, qi) => (
          <div key={q.key} className="rounded-2xl border border-vb-border bg-white p-5">
            <div className="flex items-center gap-2">
              <span className="font-semibold text-vb-muted">{qi + 1}.</span>
              <input
                className={input}
                value={q.text}
                placeholder={m.questionPlaceholder}
                onChange={(e) => updateQuestion(qi, (x) => ({ ...x, text: e.target.value }))}
              />
              <button type="button" className={small} disabled={qi === 0} title={t.common.moveUp}
                onClick={() => setQuestions((qs) => move(qs, qi, qi - 1))}>↑</button>
              <button type="button" className={small} disabled={qi === questions.length - 1} title={t.common.moveDown}
                onClick={() => setQuestions((qs) => move(qs, qi, qi + 1))}>↓</button>
              <button type="button" className={small} disabled={locked || questions.length === 1} title={m.deleteQuestion}
                onClick={() => setQuestions((qs) => qs.filter((_, i) => i !== qi))}>✕</button>
            </div>

            {/* Same left edge as the question input; right edge stops before the ↑ ↓ ✕ buttons. */}
            <div className="mt-2 pl-6 pr-[6.25rem]">
              <textarea
                className={`${input} block text-sm`}
                rows={2}
                maxLength={QUESTION_DESCRIPTION_MAX}
                value={q.description}
                placeholder={m.questionDescriptionPlaceholder}
                aria-label={m.questionDescriptionPlaceholder}
                onChange={(e) => updateQuestion(qi, (x) => ({ ...x, description: e.target.value }))}
              />
              {q.description && (
                <span className="mt-1 block text-right text-xs tabular-nums text-vb-muted">
                  {m.charCount(q.description.length, QUESTION_DESCRIPTION_MAX)}
                </span>
              )}
            </div>

            <ul className="mt-3 space-y-2 pl-6">
              {q.options.map((o, oi) => (
                <li key={o.key} className="flex items-center gap-2">
                  <span className="h-3 w-3 shrink-0 rounded-full border-2 border-vb-border" />
                  <input
                    className={`${input} py-1.5`}
                    value={o.label}
                    placeholder={m.optionPlaceholder(oi + 1)}
                    onChange={(e) =>
                      updateQuestion(qi, (x) => ({
                        ...x,
                        options: x.options.map((y, j) => (j === oi ? { ...y, label: e.target.value } : y)),
                      }))
                    }
                  />
                  <button type="button" className={small} disabled={oi === 0} title={t.common.moveUp}
                    onClick={() => updateQuestion(qi, (x) => ({ ...x, options: move(x.options, oi, oi - 1) }))}>↑</button>
                  <button type="button" className={small} disabled={oi === q.options.length - 1} title={t.common.moveDown}
                    onClick={() => updateQuestion(qi, (x) => ({ ...x, options: move(x.options, oi, oi + 1) }))}>↓</button>
                  <button type="button" className={small} disabled={locked || q.options.length <= 2} title={m.deleteOption}
                    onClick={() => updateQuestion(qi, (x) => ({ ...x, options: x.options.filter((_, j) => j !== oi) }))}>✕</button>
                </li>
              ))}
            </ul>

            {!locked && (
              <div className="mt-3 flex flex-wrap gap-1 pl-6">
                <button type="button" className={small}
                  onClick={() => updateQuestion(qi, (x) => ({ ...x, options: [...x.options, { key: newKey(), label: "" }] }))}>
                  {m.addOption}
                </button>
                {people.length > 0 && (
                  <button type="button" className={small} title={m.fillPeopleHint}
                    onClick={() =>
                      updateQuestion(qi, (x) => {
                        const kept = x.options.filter((o) => o.label.trim());
                        const have = new Set(kept.map((o) => o.label.trim().toLowerCase()));
                        const added = people.filter((p) => !have.has(p.toLowerCase())).map((label) => ({ key: newKey(), label }));
                        return { ...x, options: [...kept, ...added] };
                      })
                    }>
                    {m.fillPeople(people.length)}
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
                    {m.sameOptions}
                  </button>
                )}
              </div>
            )}
          </div>
        ))}

        {!locked && (
          <button
            type="button"
            className="w-full rounded-2xl border-2 border-dashed border-vb-border py-3 text-sm font-medium text-vb-muted hover:border-vb-primary hover:text-vb-heading"
            onClick={() =>
              // New questions reuse the last question's options: most "who is the most…" surveys share them.
              setQuestions((qs) => [...qs, blankQuestion(qs.at(-1)?.options.map((o) => o.label) ?? ["", ""])])
            }
          >
            {m.addQuestion}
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
          className="rounded-xl bg-vb-primary px-6 py-2.5 font-semibold text-vb-on-primary hover:bg-vb-primary-hover disabled:opacity-60"
        >
          {pending ? m.saving : surveyId === null ? m.create : m.save}
        </button>
        <Link
          href={surveyId === null ? routes.admin.home : routes.admin.survey(surveyId)}
          className="text-sm text-vb-muted hover:underline"
        >
          {t.common.cancel}
        </Link>
      </div>
    </div>
  );
}
