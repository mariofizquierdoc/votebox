import { Suspense } from "react";
import Link from "next/link";
import { requireAdmin } from "@/lib/auth";
import { listSurveys } from "@/lib/data";
import { routes } from "@/lib/routes";
import { t } from "@/i18n";
import { StatusBadge } from "./status-badge";

export default function AdminHome() {
  return (
    <>
      <div className="flex items-center justify-between">
        <h1 className="text-2xl font-bold">{t.admin.surveys.title}</h1>
        <Link
          href={routes.admin.newSurvey}
          className="rounded-lg bg-indigo-600 px-4 py-2 text-sm font-semibold text-white hover:bg-indigo-700"
        >
          {t.admin.surveys.new}
        </Link>
      </div>
      <Suspense fallback={<p className="mt-6 text-zinc-500">{t.common.loading}</p>}>
        <SurveyList />
      </Suspense>
    </>
  );
}

async function SurveyList() {
  await requireAdmin();
  const surveys = await listSurveys();
  if (surveys.length === 0) {
    return <p className="mt-6 text-zinc-500">{t.admin.surveys.empty}</p>;
  }
  return (
    <ul className="mt-6 divide-y divide-zinc-200 rounded-xl border border-zinc-200 bg-white">
      {surveys.map((s) => (
        <li key={s.id}>
          <Link href={routes.admin.survey(s.id)} className="flex items-center gap-4 px-4 py-3 hover:bg-zinc-50">
            <span className="flex-1 font-medium">{s.title}</span>
            <span className="text-sm text-zinc-500">{t.results.votes(s.responses)}</span>
            <StatusBadge status={s.status} />
          </Link>
        </li>
      ))}
    </ul>
  );
}
