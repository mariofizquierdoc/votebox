import { Suspense } from "react";
import Link from "next/link";
import { requireAdmin } from "@/lib/auth";
import { listSurveys } from "@/lib/data";
import { StatusBadge } from "./status-badge";

export default function AdminHome() {
  return (
    <>
      <div className="flex items-center justify-between">
        <h1 className="text-2xl font-bold">Surveys</h1>
        <Link
          href="/admin/surveys/new"
          className="rounded-lg bg-indigo-600 px-4 py-2 text-sm font-semibold text-white hover:bg-indigo-700"
        >
          + New survey
        </Link>
      </div>
      <Suspense fallback={<p className="mt-6 text-zinc-500">Loading…</p>}>
        <SurveyList />
      </Suspense>
    </>
  );
}

async function SurveyList() {
  await requireAdmin();
  const surveys = await listSurveys();
  if (surveys.length === 0) {
    return <p className="mt-6 text-zinc-500">No surveys yet. Create one with “New survey”.</p>;
  }
  return (
    <ul className="mt-6 divide-y divide-zinc-200 rounded-xl border border-zinc-200 bg-white">
      {surveys.map((s) => (
        <li key={s.id}>
          <Link href={`/admin/surveys/${s.id}`} className="flex items-center gap-4 px-4 py-3 hover:bg-zinc-50">
            <span className="flex-1 font-medium">{s.title}</span>
            <span className="text-sm text-zinc-500">{s.responses} votes</span>
            <StatusBadge status={s.status} />
          </Link>
        </li>
      ))}
    </ul>
  );
}
