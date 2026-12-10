"use client";

import { useEffect, useRef, useState, type AnimationEvent, type FormEvent } from "react";
import type { Question } from "@/lib/data";
import { t } from "@/i18n";
import { fieldValidity } from "@/i18n/validation";
import { SurveyTitle } from "../survey-title";
import { checkEmailAction, submitVoteAction } from "./actions";

// One card at a time: email card → one card per question → "¡Gracias por tu participación!",
// plus the survey's optional closing message below it.
// Tapping an option slides to the next question; tapping one on the last question records the vote.
// Voters are never shown results or links afterwards.

const emailValidity = fieldValidity({
  valueMissing: t.validation.emailMissing,
  typeMismatch: t.validation.emailInvalid,
});

type Step = "email" | number; // number = question index
type Phase = "idle" | "leaving" | "submitting" | "done";
type Direction = "forward" | "back";

export function VoteForm({
  slug,
  title,
  description,
  closingMessage,
  questions,
}: {
  slug: string;
  title: string;
  description: string | null;
  closingMessage: string | null;
  questions: Question[];
}) {
  const [step, setStep] = useState<Step>("email");
  const [email, setEmail] = useState("");
  const [answers, setAnswers] = useState<Map<number, number>>(() => new Map());
  const [phase, setPhase] = useState<Phase>("idle");
  const [direction, setDirection] = useState<Direction>("forward");
  const [checking, setChecking] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const nextStep = useRef<Step>("email"); // where to go once the leaving animation ends
  const headingRef = useRef<HTMLHeadingElement>(null);

  // Move keyboard/screen-reader focus to each new question.
  useEffect(() => {
    if (step !== "email") headingRef.current?.focus({ preventScroll: true });
  }, [step]);

  function goTo(target: Step, dir: Direction) {
    nextStep.current = target;
    setDirection(dir);
    setError(null);
    setPhase("leaving"); // the card plays its exit animation; onAnimationEnd switches the step
  }

  function onAnimationEnd(e: AnimationEvent<HTMLDivElement>) {
    if (e.target !== e.currentTarget || phase !== "leaving") return;
    setStep(nextStep.current);
    setPhase("idle");
  }

  async function start(e: FormEvent<HTMLFormElement>) {
    e.preventDefault();
    if (checking || phase !== "idle") return;
    setChecking(true);
    setError(null);
    try {
      const result = await checkEmailAction(slug, email);
      if (result.ok) goTo(0, "forward");
      else setError(result.error);
    } catch {
      setError(t.errors.network);
    } finally {
      setChecking(false);
    }
  }

  async function submit(all: Map<number, number>) {
    setPhase("submitting");
    setError(null);
    try {
      const result = await submitVoteAction(slug, email, [...all.entries()]);
      if (result.ok) {
        setPhase("done");
        return;
      }
      setError(result.error);
    } catch {
      setError(t.errors.network);
    }
    setPhase("idle"); // stays on the last card; "Reintentar" or another tap resubmits
  }

  function choose(index: number, questionId: number, optionId: number) {
    if (phase !== "idle") return; // ignore taps mid-animation or mid-submit (no double taps)
    const updated = new Map(answers).set(questionId, optionId);
    setAnswers(updated);
    if (index === questions.length - 1) void submit(updated);
    else goTo(index + 1, "forward");
  }

  if (phase === "done") {
    return (
      <div className="card-in-forward flex min-h-[60vh] flex-col items-center justify-center">
        <p className="vb-thanks text-center">{t.vote.thanks}</p>
        {closingMessage && <p className="vb-closing mt-4 text-center">{closingMessage}</p>}
      </div>
    );
  }

  const index = typeof step === "number" ? step : null;
  const question = index === null ? null : questions[index];
  const total = questions.length;
  const animation = phase === "leaving" ? `card-out-${direction}` : `card-in-${direction}`;

  return (
    <div className="overflow-x-hidden">
      {index !== null && (
        <div className="mb-8">
          <p className="truncate text-sm font-medium text-vb-muted">{title}</p>
          <div className="mt-3 flex items-center gap-3">
            <div className="h-1.5 flex-1 rounded-full bg-vb-accent-track">
              {/* vb-progress-fill: on Sunset a tennis ball rides (and rolls) on the tip; see themes.css. */}
              <div
                className="vb-progress-fill relative h-full rounded-full bg-vb-accent transition-[width] duration-500 ease-out"
                style={{ width: `${((index + 1) / total) * 100}%`, "--vb-progress": (index + 1) / total } as React.CSSProperties}
              />
            </div>
            <span aria-hidden="true" className="text-sm tabular-nums text-vb-muted">
              {t.vote.progress(index + 1, total)}
            </span>
          </div>
          <p className="sr-only" aria-live="polite">
            {t.vote.progressLabel(index + 1, total)}
          </p>
        </div>
      )}

      <div key={String(step)} className={animation} onAnimationEnd={onAnimationEnd}>
        {question === null || index === null ? (
          <form onSubmit={start} className="space-y-6">
            <div className="vb-intro">
              <SurveyTitle title={title} className="text-3xl" />
              {description && <p className="mt-3 text-vb-muted">{description}</p>}
            </div>
            <label className="block">
              <span className="font-medium">{t.vote.emailLabel}</span>
              <input
                type="email"
                name="email"
                required
                autoComplete="email"
                value={email}
                onChange={(e) => setEmail(e.target.value)}
                {...emailValidity}
                className="mt-1 w-full rounded-lg border border-vb-option-border bg-transparent px-3 py-3 text-lg text-vb-text focus:border-vb-primary focus:outline-none"
              />
              <span className="mt-1 block text-sm text-vb-muted">{t.vote.emailHint}</span>
            </label>
            {error && <ErrorBox message={error} />}
            <button
              type="submit"
              disabled={checking}
              className="vb-primary w-full rounded-xl py-3 text-lg font-semibold shadow-sm hover:brightness-110 disabled:opacity-60"
            >
              {checking ? t.vote.checking : t.vote.start}
            </button>
          </form>
        ) : (
          <div>
            <h2 ref={headingRef} tabIndex={-1} id="question" className="vb-heading text-2xl outline-none">
              {question.text}
            </h2>
            {question.description && (
              <p id="question-desc" className="vb-question-desc mt-3 text-lg">
                {question.description}
              </p>
            )}
            <div
              role="radiogroup"
              aria-labelledby="question"
              aria-describedby={question.description ? "question-desc" : undefined}
              className="mt-6 grid gap-3"
            >
              {question.options.map((o) => {
                const selected = answers.get(question.id) === o.id;
                return (
                  <button
                    key={o.id}
                    type="button"
                    role="radio"
                    aria-checked={selected}
                    onClick={() => choose(index, question.id, o.id)}
                    className={`w-full rounded-xl border-2 px-4 py-4 text-left text-lg font-medium transition-colors ${
                      selected
                        ? "vb-primary border-vb-primary"
                        : "border-vb-option-border hover:border-vb-primary hover:bg-vb-option-hover"
                    }`}
                  >
                    {o.label}
                  </button>
                );
              })}
            </div>

            {phase === "submitting" && <p className="mt-4 text-center text-vb-muted">{t.vote.submitting}</p>}
            {error && (
              <div className="mt-4 space-y-3">
                <ErrorBox message={error} />
                <button
                  type="button"
                  onClick={() => void submit(answers)}
                  className="w-full rounded-xl border-2 border-vb-option-border py-2.5 font-semibold hover:bg-vb-option-hover"
                >
                  {t.vote.retry}
                </button>
              </div>
            )}

            {index > 0 && (
              <button
                type="button"
                onClick={() => phase === "idle" && goTo(index - 1, "back")}
                className={`mt-6 text-sm text-vb-muted hover:text-vb-text ${phase === "idle" ? "" : "invisible"}`}
              >
                {t.vote.back}
              </button>
            )}
          </div>
        )}
      </div>
    </div>
  );
}

function ErrorBox({ message }: { message: string }) {
  return (
    <p role="alert" className="rounded-lg border border-red-200 bg-red-50 px-3 py-2 text-red-800">
      {message}
    </p>
  );
}
