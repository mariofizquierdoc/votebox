import { Suspense } from "react";
import { requireAdmin } from "@/lib/auth";
import { SurveyEditor } from "../survey-editor";
import { peopleNames } from "../people";
import { t } from "@/i18n";

export default function NewSurveyPage() {
  return (
    <>
      <h1 className="mb-6 text-2xl font-bold">{t.admin.editor.newTitle}</h1>
      <Suspense fallback={<p className="text-zinc-500">{t.common.loading}</p>}>
        <NewSurvey />
      </Suspense>
    </>
  );
}

async function NewSurvey() {
  await requireAdmin();
  return (
    <SurveyEditor
      surveyId={null}
      initial={{ title: "", slug: "", description: "", questions: [] }}
      locked={false}
      people={await peopleNames()}
    />
  );
}
