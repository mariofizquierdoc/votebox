"use client";

import { useEffect, useState } from "react";
import type { Results } from "@/lib/data";
import { routes } from "@/lib/routes";
import { formatNumber, formatPercent, t } from "@/i18n";

const POLL_MS = 4000;

export function LiveResults({ slug, title, initial }: { slug: string; title: string; initial: Results }) {
  const [results, setResults] = useState(initial);
  // Bars start at 0 and animate to their values on first paint.
  const [mounted, setMounted] = useState(false);

  useEffect(() => {
    const raf = requestAnimationFrame(() => setMounted(true));
    const timer = setInterval(async () => {
      const res = await fetch(routes.api.results(slug), { cache: "no-store" });
      if (res.ok) setResults(await res.json());
    }, POLL_MS);
    return () => {
      cancelAnimationFrame(raf);
      clearInterval(timer);
    };
  }, [slug]);

  return (
    <div className="mx-auto max-w-3xl px-6 py-12">
      <h1 className="text-4xl font-black tracking-tight">{title}</h1>
      <p className="mt-2 text-zinc-400">
        {t.results.votes(results.totalResponses)} · {t.results.live}
      </p>

      <div className="mt-10 space-y-12">
        {results.questions.map((q) => {
          const max = Math.max(0, ...q.options.map((o) => o.votes));
          return (
            <section key={q.id}>
              <h2 className="text-2xl font-bold">{q.text}</h2>
              <ul className="mt-4 space-y-3">
                {q.options.map((o) => {
                  const ratio = results.totalResponses ? o.votes / results.totalResponses : 0;
                  const pct = ratio * 100;
                  const winner = max > 0 && o.votes === max;
                  return (
                    <li key={o.id}>
                      <div className="mb-1 flex justify-between text-sm">
                        <span className={winner ? "font-bold text-amber-300" : "text-zinc-300"}>
                          {winner && "🏆 "}
                          {o.label}
                        </span>
                        <span className="tabular-nums text-zinc-400">
                          {formatNumber(o.votes)} · {formatPercent(ratio)}
                        </span>
                      </div>
                      <div className="h-4 overflow-hidden rounded-full bg-zinc-800">
                        <div
                          className={`h-full rounded-full transition-[width] duration-1000 ease-out ${
                            winner ? "bg-amber-400" : "bg-indigo-500"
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
