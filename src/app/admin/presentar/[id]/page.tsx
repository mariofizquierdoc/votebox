import { Suspense } from "react";
import { notFound } from "next/navigation";
import { requireAdmin } from "@/lib/auth";
import { getResults, getSurveyById } from "@/lib/data";
import { THEMES } from "@/themes";
import { Logo } from "../../../encuesta/theme-frame";
import { Presentation } from "./presentation";

// The TV presentation: full screen, no admin header (outside the (panel) group), in the survey's theme.
export default function PresentPage({ params }: PageProps<"/admin/presentar/[id]">) {
  return (
    <Suspense fallback={<div className="min-h-dvh bg-black" />}>
      <Present params={params} />
    </Suspense>
  );
}

async function Present({ params }: { params: PageProps<"/admin/presentar/[id]">["params"] }) {
  await requireAdmin();
  const id = Number((await params).id);
  const survey = Number.isInteger(id) ? await getSurveyById(id) : null;
  if (!survey) notFound();
  const initial = await getResults(survey.id);
  return (
    <div data-theme={survey.theme} className="vb-page relative flex h-dvh flex-col overflow-hidden">
      <Logo variant={THEMES[survey.theme].logo} className="absolute top-[3vh] left-[3vw] z-10 text-[clamp(1.25rem,2.2vw,2.5rem)]" />
      <Presentation surveyId={survey.id} slug={survey.slug} title={survey.title} initial={initial} />
    </div>
  );
}
