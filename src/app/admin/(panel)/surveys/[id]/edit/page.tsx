import { Suspense } from "react";
import { notFound } from "next/navigation";
import { requireAdmin } from "@/lib/auth";
import { getSurveyDraft } from "@/lib/survey-editor";
import { SurveyEditor } from "../../survey-editor";
import { peopleNames } from "../../people";

export default function EditSurveyPage({ params }: PageProps<"/admin/surveys/[id]/edit">) {
  return (
    <>
      <h1 className="mb-6 text-2xl font-bold">Edit survey</h1>
      <Suspense fallback={<p className="text-zinc-500">Loading…</p>}>
        <EditSurvey params={params} />
      </Suspense>
    </>
  );
}

async function EditSurvey({ params }: { params: PageProps<"/admin/surveys/[id]/edit">["params"] }) {
  await requireAdmin();
  const id = Number((await params).id);
  const found = Number.isInteger(id) ? await getSurveyDraft(id) : null;
  if (!found) notFound();
  return (
    <SurveyEditor
      surveyId={id}
      initial={found.draft}
      locked={found.responses > 0}
      people={await peopleNames()}
    />
  );
}
