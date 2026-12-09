import { Suspense } from "react";
import { notFound } from "next/navigation";
import { getQuestions, getSurveyBySlug } from "@/lib/data";
import { t } from "@/i18n";
import { VoteForm } from "./vote-form";

export default function SurveyPage({ params }: PageProps<"/encuesta/[slug]">) {
  return (
    <main className="mx-auto w-full max-w-xl px-4 py-12">
      <Suspense fallback={<p className="text-zinc-500">{t.common.loading}</p>}>
        <Survey params={params} />
      </Suspense>
    </main>
  );
}

async function Survey({ params }: { params: PageProps<"/encuesta/[slug]">["params"] }) {
  const { slug } = await params;
  const survey = await getSurveyBySlug(slug);
  if (!survey || survey.status === "draft" || survey.status === "archived") notFound();

  // Voters never get a path to results from here: the admin shares the public results URL separately.
  if (survey.status === "closed") {
    return (
      <>
        <h1 className="text-3xl font-bold tracking-tight">{survey.title}</h1>
        <p className="mt-4 text-zinc-600">{t.vote.closed}</p>
      </>
    );
  }

  const questions = await getQuestions(survey.id);
  return <VoteForm slug={slug} title={survey.title} description={survey.description} questions={questions} />;
}
