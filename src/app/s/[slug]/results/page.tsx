import { Suspense } from "react";
import { notFound } from "next/navigation";
import { getResults, getSurveyBySlug } from "@/lib/data";
import { isAdmin } from "@/lib/auth";
import { LiveResults } from "./live-results";

export default function ResultsPage({ params }: PageProps<"/s/[slug]/results">) {
  return (
    <main className="min-h-full bg-zinc-950 text-white">
      <Suspense fallback={<p className="p-12 text-zinc-400">Loading results…</p>}>
        <Results params={params} />
      </Suspense>
    </main>
  );
}

async function Results({ params }: { params: PageProps<"/s/[slug]/results">["params"] }) {
  const { slug } = await params;
  const survey = await getSurveyBySlug(slug);
  // Admins can preview results before making them public.
  if (!survey || (!survey.resultsPublic && !(await isAdmin()))) notFound();
  const initial = await getResults(survey.id);
  return <LiveResults slug={slug} title={survey.title} initial={initial} />;
}
