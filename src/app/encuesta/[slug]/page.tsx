import { Suspense } from "react";
import { notFound } from "next/navigation";
import { getQuestions, getSurveyBySlug } from "@/lib/data";
import { routes } from "@/lib/routes";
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

  if (survey.status === "closed") {
    return (
      <Header title={survey.title}>
        <p className="mt-4 text-zinc-600">{t.vote.closed}</p>
        {survey.resultsPublic && (
          <a className="mt-4 inline-block font-medium text-indigo-600 underline" href={routes.results(slug)}>
            {t.vote.seeResults}
          </a>
        )}
      </Header>
    );
  }

  const questions = await getQuestions(survey.id);
  return (
    <Header title={survey.title} description={survey.description}>
      <VoteForm slug={slug} questions={questions} />
    </Header>
  );
}

function Header({
  title,
  description,
  children,
}: {
  title: string;
  description?: string | null;
  children: React.ReactNode;
}) {
  return (
    <>
      <h1 className="text-3xl font-bold tracking-tight">{title}</h1>
      {description && <p className="mt-2 text-zinc-600">{description}</p>}
      {children}
    </>
  );
}
