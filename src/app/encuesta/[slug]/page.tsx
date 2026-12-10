import { Suspense } from "react";
import { notFound } from "next/navigation";
import { getQuestions, getSurveyBySlug } from "@/lib/data";
import { t } from "@/i18n";
import { SurveyTitle } from "../survey-title";
import { ThemeFrame } from "../theme-frame";
import { VoteForm } from "./vote-form";

export default function SurveyPage({ params }: PageProps<"/encuesta/[slug]">) {
  // Empty fallback on purpose: the theme isn't known until the survey is read, and showing
  // MEDEC-styled content first would flash before a Sunset survey appears.
  return (
    <main className="flex flex-1 flex-col">
      <Suspense fallback={<div className="min-h-dvh" />}>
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
      <ThemeFrame theme={survey.theme}>
        <SurveyTitle title={survey.title} className="text-center text-3xl" />
        <p className="mt-4 text-center text-vb-muted">{t.vote.closed}</p>
      </ThemeFrame>
    );
  }

  const questions = await getQuestions(survey.id);
  return (
    <ThemeFrame theme={survey.theme}>
      <VoteForm
        slug={slug}
        title={survey.title}
        description={survey.description}
        closingMessage={survey.closingMessage}
        questions={questions}
      />
    </ThemeFrame>
  );
}
