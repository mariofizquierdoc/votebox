"use client";

import { useCallback, useEffect, useMemo, useRef, useState, useSyncExternalStore } from "react";
import type { Results, ResultsFeed } from "@/lib/data";
import { routes } from "@/lib/routes";
import { formatPercent, t } from "@/i18n";
import { SurveyTitle } from "../../../encuesta/survey-title";
import { finishPresentationAction, startPresentation } from "../../actions";
import { Confetti } from "./confetti";

// TV presentation, driven by the host: → / space / PageDown / Enter (or a clicker, or a click on the right half)
// moves on, ← / PageUp (or the left half) goes back, F toggles full screen, Home goes back to the start.
// Steps: intro → per question [the question alone → countdown reveal] → winners wall.
// Countdown: options appear from last place to first, the winner(s) last, with confetti.

const m = t.presentation;
const POLL_MS = 4000;

type Step = { kind: "intro" } | { kind: "question"; q: number } | { kind: "reveal"; q: number } | { kind: "wall" };

type Row = { id: number; label: string; ratio: number; width: number; winner: boolean; group: number };
/** One question's ranking, frozen when its countdown starts so late votes can't reshuffle it mid-reveal. */
type Ranked = { total: number; rows: Row[]; groups: number };

function rank(question: Results["questions"][number], total: number): Ranked {
  const max = Math.max(0, ...question.options.map((o) => o.votes));
  // Highest first; ties keep the editor's order (sort is stable).
  const sorted = [...question.options].sort((a, b) => b.votes - a.votes);
  const winners = max > 0 ? sorted.filter((o) => o.votes === max).length : 0;
  const n = sorted.length;
  const rows = sorted.map((o, i) => ({
    id: o.id,
    label: o.label,
    ratio: total ? o.votes / total : 0,
    width: max ? (o.votes / max) * 100 : 0,
    winner: max > 0 && o.votes === max,
    // Reveal order: bottom row first (group 0) up to the winners, who all share the last group.
    group: i < winners ? n - winners : n - 1 - i,
  }));
  return { total, rows, groups: winners ? n - winners + 1 : n };
}

const reducedMotionQuery = "(prefers-reduced-motion: reduce)";
function useReducedMotion() {
  return useSyncExternalStore(
    (cb) => {
      const mq = window.matchMedia(reducedMotionQuery);
      mq.addEventListener("change", cb);
      return () => mq.removeEventListener("change", cb);
    },
    () => window.matchMedia(reducedMotionQuery).matches,
    () => false,
  );
}

export function Presentation({
  surveyId,
  slug,
  title,
  initial,
}: {
  surveyId: number;
  slug: string;
  title: string;
  initial: Results;
}) {
  const [results, setResults] = useState(initial);
  const [index, setIndex] = useState(0);
  const [direction, setDirection] = useState<"forward" | "back">("forward");
  const [frozen, setFrozen] = useState<Map<number, Ranked>>(() => new Map());
  const [revealed, setRevealed] = useState(0); // groups shown in the current countdown
  const [idle, setIdle] = useState(false);
  const finished = useRef(false);
  const reducedMotion = useReducedMotion();

  const questions = results.questions;
  const steps = useMemo<Step[]>(
    () => [
      { kind: "intro" },
      ...questions.flatMap((_, q): Step[] => [
        { kind: "question", q },
        { kind: "reveal", q },
      ]),
      { kind: "wall" },
    ],
    [questions],
  );
  const step = steps[Math.min(index, steps.length - 1)];

  const ranked = useCallback(
    (q: number) => frozen.get(questions[q].id) ?? rank(questions[q], results.totalResponses),
    [frozen, questions, results.totalResponses],
  );
  const current = step.kind === "reveal" ? ranked(step.q) : null;
  const countdownDone = current !== null && revealed >= current.groups;

  // Phones on the results link show "Mira la pantalla" while this page is open.
  useEffect(() => {
    void startPresentation(surveyId);
  }, [surveyId]);

  // Keep the numbers fresh (late votes); this admin page always gets the full results.
  useEffect(() => {
    const timer = setInterval(async () => {
      try {
        const res = await fetch(routes.api.results(slug), { cache: "no-store" });
        if (!res.ok) return;
        const feed: ResultsFeed = await res.json();
        if (!feed.presenting) setResults(feed);
      } catch {
        // Offline or server restarting: keep the last results.
      }
    }, POLL_MS);
    return () => clearInterval(timer);
  }, [slug]);

  const go = useCallback(
    (target: number) => {
      const next = Math.max(0, Math.min(target, steps.length - 1));
      if (next === index) return;
      const s = steps[next];
      if (s.kind === "reveal") {
        const qid = questions[s.q].id;
        if (!frozen.has(qid)) {
          setFrozen((f) => new Map(f).set(qid, rank(questions[s.q], results.totalResponses)));
        }
        // Forward: run the countdown. Back (from the next question): show it already revealed.
        setRevealed(next > index ? 0 : Number.MAX_SAFE_INTEGER);
      }
      if (s.kind === "wall" && !finished.current) {
        finished.current = true;
        void finishPresentationAction(surveyId); // phones switch to the full results
      }
      setDirection(next > index ? "forward" : "back");
      setIndex(next);
    },
    [index, steps, questions, frozen, results.totalResponses, surveyId],
  );

  const next = useCallback(() => {
    // A press during a countdown finishes it; the following press moves on.
    if (current && !countdownDone) setRevealed(current.groups);
    else go(index + 1);
  }, [current, countdownDone, go, index]);
  const back = useCallback(() => go(index - 1), [go, index]);

  // The countdown: one more group every beat, the winners last.
  useEffect(() => {
    if (!current || countdownDone) return;
    const beat = reducedMotion ? 600 : Math.min(1200, 7000 / current.groups);
    const timer = setTimeout(() => setRevealed((r) => r + 1), revealed === 0 ? 700 : beat);
    return () => clearTimeout(timer);
  }, [current, countdownDone, revealed, reducedMotion]);

  // Confetti when the winner appears (not when stepping back onto an already revealed question).
  // Confetti bursts whenever its `fire` value changes to a non-zero one: here, the step's index.
  const celebrate = countdownDone && (current?.total ?? 0) > 0 && direction === "forward" && !reducedMotion;

  useEffect(() => {
    function onKey(e: KeyboardEvent) {
      if (e.altKey || e.ctrlKey || e.metaKey) return;
      if (["ArrowRight", " ", "PageDown", "Enter"].includes(e.key)) next();
      else if (["ArrowLeft", "PageUp", "Backspace"].includes(e.key)) back();
      else if (e.key === "Home") go(0);
      else if (e.key === "End") go(steps.length - 1);
      else if (e.key === "f" || e.key === "F") {
        if (document.fullscreenElement) void document.exitFullscreen();
        else void document.documentElement.requestFullscreen().catch(() => {});
      } else return;
      e.preventDefault();
    }
    window.addEventListener("keydown", onKey);
    return () => window.removeEventListener("keydown", onKey);
  }, [next, back, go, steps.length]);

  // Hide the cursor after 2 s without moving the mouse.
  useEffect(() => {
    let timer = setTimeout(() => setIdle(true), 2000);
    function onMove() {
      setIdle(false);
      clearTimeout(timer);
      timer = setTimeout(() => setIdle(true), 2000);
    }
    window.addEventListener("mousemove", onMove);
    return () => {
      clearTimeout(timer);
      window.removeEventListener("mousemove", onMove);
    };
  }, []);

  const winnerNames = current && countdownDone ? current.rows.filter((r) => r.winner).map((r) => r.label) : [];

  return (
    <div
      className={`flex flex-1 flex-col select-none ${idle ? "cursor-none" : "cursor-pointer"}`}
      onClick={(e) => (e.clientX > window.innerWidth / 2 ? next() : back())}
    >
      <div key={index} className={`flex flex-1 flex-col px-[6vw] py-[9vh] card-in-${direction}`}>
        {step.kind === "intro" && (
          <div className="m-auto text-center">
            <SurveyTitle title={title} className="vb-present-title" />
            <p className="mt-[3vh] text-[clamp(1.25rem,2.2vw,2.5rem)] text-vb-muted">
              {m.votes(results.totalResponses)}
            </p>
            <p className="vb-present-pulse mt-[8vh] text-[clamp(1rem,1.6vw,1.75rem)] text-vb-muted">{m.start}</p>
          </div>
        )}

        {step.kind === "question" && (
          <div className="m-auto max-w-[80vw] text-center">
            <p className="text-[clamp(1rem,1.6vw,1.75rem)] text-vb-muted">{m.question(step.q + 1, questions.length)}</p>
            <h1 className="vb-heading vb-present-question mt-[3vh]">{questions[step.q].text}</h1>
            {questions[step.q].description && (
              // Long descriptions (up to 500 chars) get a smaller size so they still fit a 720p screen.
              <p
                className={`vb-question-desc mx-auto mt-[4vh] max-w-[70vw] ${
                  questions[step.q].description!.length > 220
                    ? "text-[clamp(1rem,1.5vw,1.75rem)]"
                    : "text-[clamp(1.1rem,2vw,2.25rem)]"
                }`}
              >
                {questions[step.q].description}
              </p>
            )}
          </div>
        )}

        {step.kind === "reveal" && current && (
          <div className="flex flex-1 flex-col">
            <p className="text-center text-[clamp(0.9rem,1.3vw,1.5rem)] text-vb-muted">
              {m.question(step.q + 1, questions.length)}
            </p>
            <h1 className="vb-heading mt-[1vh] text-center text-[clamp(1.5rem,3.2vw,3.5rem)] leading-tight">
              {questions[step.q].text}
            </h1>
            {current.total === 0 ? (
              <p className="m-auto text-[clamp(1.25rem,2.5vw,3rem)] text-vb-muted">{m.noVotes}</p>
            ) : (
              <ul
                className="mx-auto mt-[5vh] flex w-full max-w-[85vw] flex-1 flex-col justify-center gap-[0.45em]"
                // A winner row is about 2.5 rows tall (name line + bar line), so it counts for more.
                style={{
                  fontSize: `clamp(0.9rem, min(2.6vw, ${34 / (current.rows.length + 1.5 * winnerCount(current))}vh), 3rem)`,
                }}
              >
                {current.rows.map((r) => {
                  const shown = r.group < revealed;
                  const crowned = r.winner && countdownDone;
                  return (
                    <li
                      key={r.id}
                      className={`grid grid-cols-[minmax(0,40%)_1fr_4.5em] items-center gap-x-[0.6em] transition-[opacity,transform] duration-500 ${
                        shown ? "opacity-100" : "opacity-0"
                      } ${crowned ? "vb-present-winner-row" : ""}`}
                    >
                      {/* Winners get their name on its own line, centered above the bar: room for long names
                          and the Sunset script's swashes. Based on r.winner (not crowned) so the space is
                          reserved while the row is still hidden and nothing moves when it appears. */}
                      {r.winner ? (
                        <>
                          {/* Always in the winner style: the row is invisible until it's crowned, and a style
                              switch would change its height. */}
                          <span className="vb-present-winner-name vb-present-winner col-span-3 text-center font-bold">
                            🏆 {r.label}
                          </span>
                          <span aria-hidden="true" />
                        </>
                      ) : (
                        <span className="line-clamp-2 text-right leading-tight text-vb-text [overflow-wrap:anywhere]">
                          {r.label}
                        </span>
                      )}
                      <span className="h-[0.9em] overflow-hidden rounded-full bg-vb-bar-track">
                        <span
                          className={`block h-full rounded-full transition-[width] ease-out motion-safe:duration-1000 ${
                            r.winner && countdownDone ? "bg-vb-bar-winner" : "bg-vb-bar"
                          }`}
                          style={{ width: shown ? `${Math.max(r.width, 1)}%` : "0%" }}
                        />
                      </span>
                      <span className={`tabular-nums ${crowned ? "font-bold text-vb-winner-text" : "text-vb-muted"}`}>
                        {formatPercent(r.ratio)}
                      </span>
                    </li>
                  );
                })}
              </ul>
            )}
            <p aria-live="polite" className="sr-only">
              {winnerNames.join(", ")}
            </p>
          </div>
        )}

        {step.kind === "wall" && (
          <div className="flex flex-1 flex-col">
            <h1 className="vb-present-wall-title text-center">{m.winnersTitle}</h1>
            <ul
              className="m-auto mt-[5vh] grid w-full gap-[2vw]"
              style={{ gridTemplateColumns: `repeat(${wallColumns(questions.length)}, minmax(0, 1fr))` }}
            >
              {questions.map((q, i) => {
                const r = ranked(i);
                const winners = r.rows.filter((row) => row.winner);
                return (
                  <li key={q.id} className="vb-present-card rounded-[1.5vw] p-[2vw] text-center">
                    <p className="text-[clamp(0.9rem,1.3vw,1.5rem)] text-vb-muted">{q.text}</p>
                    <p className="vb-present-winner mt-[1.5vh] text-[clamp(1.25rem,2.6vw,3rem)] font-bold leading-tight">
                      {winners.length ? `🏆 ${winners.map((w) => w.label).join(" · ")}` : "—"}
                    </p>
                    {winners.length > 0 && (
                      <p className="mt-[1vh] text-[clamp(0.9rem,1.4vw,1.6rem)] tabular-nums text-vb-muted">
                        {formatPercent(winners[0].ratio)}
                      </p>
                    )}
                  </li>
                );
              })}
            </ul>
          </div>
        )}
      </div>

      {step.kind === "intro" && (
        <p className="pb-[3vh] text-center text-[clamp(0.75rem,1vw,1.1rem)] text-vb-muted">{m.keysHint}</p>
      )}
      <Confetti fire={celebrate ? index : 0} />
    </div>
  );
}

function winnerCount(r: Ranked): number {
  return r.rows.filter((row) => row.winner).length;
}

function wallColumns(n: number): number {
  if (n <= 2) return Math.max(n, 1);
  if (n <= 4) return 2;
  if (n <= 9) return 3;
  return 4;
}
