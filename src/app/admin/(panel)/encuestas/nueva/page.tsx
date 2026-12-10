import { Suspense } from "react";
import { requireAdmin } from "@/lib/auth";
import { SurveyEditor } from "../survey-editor";
import { peopleNames } from "../people";
import { t } from "@/i18n";
import { DEFAULT_THEME } from "@/themes";

export default function NewSurveyPage() {
  return (
    <>
      <h1 className="mb-6 text-2xl font-bold text-vb-heading">{t.admin.editor.newTitle}</h1>
      <Suspense fallback={<p className="text-vb-muted">{t.common.loading}</p>}>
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
      initial={{ title: "", slug: "", description: "", closingMessage: "", theme: DEFAULT_THEME, questions: [] }}
      locked={false}
      people={await peopleNames()}
    />
  );
}
