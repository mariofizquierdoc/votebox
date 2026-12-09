"use client";

import { useEffect, useState } from "react";
import type { Results } from "@/lib/data";
import { routes } from "@/lib/routes";
import { formatNumber, formatPercent, t } from "@/i18n";
import { SurveyTitle } from "../../survey-title";

const POLL_MS = 4000;

export function LiveResults({ slug, title, initial }: { slug: string; title: string; initial: Results }) {
  const [results, setResults] = useState(initial);
  // Bars start at 0 and animate to their values on first paint.
  const [mounted, setMounted] = useState(false);

  useEffect(() => {
    const raf = requestAnimationFrame(() => setMounted(true));
    const timer = setInterval(async () => {
      try {
        const res = await fetch(routes.api.results(slug), { cache: "no-store" });
        if (res.ok) setResults(await res.json());
      } catch {
        // Offline or server restarting: keep the last results and try again on the next tick.
      }
    }, POLL_MS);
    return () => {
      cancelAnimationFrame(raf);
      clearInterval(timer);
    };
  }, [slug]);

  return (
    <div>
      <SurveyTitle title={title} className="text-center text-3xl sm:text-4xl" />
      <p className="mt-3 text-center text-vb-muted">
        {t.results.votes(results.totalResponses)} · {t.results.live}
      </p>

      <div className="mt-10 space-y-12">
        {results.questions.map((q) => {
          const max = Math.max(0, ...q.options.map((o) => o.votes));
          return (
            <section key={q.id}>
              <h2 className="vb-heading text-xl sm:text-2xl">{q.text}</h2>
              <ul className="mt-4 space-y-3">
                {q.options.map((o) => {
                  const ratio = results.totalResponses ? o.votes / results.totalResponses : 0;
                  const pct = ratio * 100;
                  const winner = max > 0 && o.votes === max;
                  return (
                    <li key={o.id}>
                      <div className="mb-1 flex justify-between text-sm">
                        <span className={winner ? "font-bold text-vb-winner-text" : "text-vb-text"}>
                          {winner && "🏆 "}
                          {o.label}
                        </span>
                        <span className="tabular-nums text-vb-muted">
                          {formatNumber(o.votes)} · {formatPercent(ratio)}
                        </span>
                      </div>
                      <div className="h-4 overflow-hidden rounded-full bg-vb-bar-track">
                        <div
                          className={`h-full rounded-full transition-[width] duration-1000 ease-out ${
                            winner ? "bg-vb-bar-winner" : "bg-vb-bar"
                          }`}
                          style={{ width: mounted ? `${pct}%` : "0%" }}
                        />
                      </div>
                    </li>
                  );
                })}
              </ul>
            </section>
          );
        })}
      </div>
    </div>
  );
}
