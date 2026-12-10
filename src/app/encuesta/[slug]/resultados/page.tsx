import { Suspense } from "react";
import { notFound } from "next/navigation";
import { getResults, getSurveyBySlug, type ResultsFeed } from "@/lib/data";
import { isAdmin } from "@/lib/auth";
import { t } from "@/i18n";
import { ThemeFrame } from "../../theme-frame";
import { LiveResults } from "./live-results";

export default function ResultsPage({ params }: PageProps<"/encuesta/[slug]/resultados">) {
  return (
    // Empty fallback: the theme isn't known until the survey is read (avoids a flash of the wrong theme).
    <main className="flex flex-1 flex-col">
      <Suspense fallback={<div className="min-h-dvh" aria-label={t.results.loading} />}>
        <Results params={params} />
      </Suspense>
    </main>
  );
}

async function Results({ params }: { params: PageProps<"/encuesta/[slug]/resultados">["params"] }) {
  const { slug } = await params;
  const survey = await getSurveyBySlug(slug);
  if (!survey) notFound();
  // Admins can preview results before making them public. While the TV presentation runs, everyone
  // else sees "Mira la pantalla" (even if results are still private) and gets the results at the end.
  const admin = await isAdmin();
  if (!survey.resultsPublic && !survey.presenting && !admin) notFound();
  const initial: ResultsFeed = survey.presenting && !admin ? { presenting: true } : await getResults(survey.id);
  return (
    <ThemeFrame theme={survey.theme} width="wide">
      <LiveResults slug={slug} title={survey.title} initial={initial} />
    </ThemeFrame>
  );
}
