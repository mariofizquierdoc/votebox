import { Suspense } from "react";
import Link from "next/link";
import { notFound } from "next/navigation";
import { requireAdmin } from "@/lib/auth";
import { getResults, getSurveyById, getVoterStatus, type SurveyStatus } from "@/lib/data";
import { changeStatus, deleteSurveyAction, resetVote, toggleResultsPublic } from "../../../actions";
import { ConfirmButton } from "../../confirm-button";
import { StatusBadge } from "../../status-badge";

export default function SurveyAdminPage({ params }: PageProps<"/admin/surveys/[id]">) {
  return (
    <Suspense fallback={<p className="text-zinc-500">Loading…</p>}>
      <SurveyAdmin params={params} />
    </Suspense>
  );
}

const NEXT_STATUS: Partial<Record<SurveyStatus, { to: SurveyStatus; label: string }[]>> = {
  draft: [{ to: "open", label: "Open voting" }],
  open: [{ to: "closed", label: "Close voting" }],
  closed: [
    { to: "open", label: "Reopen voting" },
    { to: "archived", label: "Archive" },
  ],
  archived: [{ to: "closed", label: "Unarchive" }],
};

async function SurveyAdmin({ params }: { params: PageProps<"/admin/surveys/[id]">["params"] }) {
  await requireAdmin();
  const id = Number((await params).id);
  const survey = Number.isInteger(id) ? await getSurveyById(id) : null;
  if (!survey) notFound();
  const [results, voters] = await Promise.all([getResults(survey.id), getVoterStatus(survey.id)]);

  const btn = "rounded-lg border border-zinc-300 bg-white px-3 py-1.5 text-sm font-medium hover:bg-zinc-50";

  return (
    <div className="space-y-10">
      <div>
        <div className="flex items-center gap-3">
          <h1 className="text-2xl font-bold">{survey.title}</h1>
          <StatusBadge status={survey.status} />
        </div>
        <p className="mt-1 text-sm text-zinc-500">
          Voting link: <code>/s/{survey.slug}</code> · Results: <code>/s/{survey.slug}/results</code>
        </p>
        <div className="mt-4 flex flex-wrap gap-2">
          {NEXT_STATUS[survey.status]?.map((s) => (
            <form key={s.to} action={changeStatus.bind(null, survey.id, s.to)}>
              <button className={btn}>{s.label}</button>
            </form>
          ))}
          <form action={toggleResultsPublic.bind(null, survey.id, !survey.resultsPublic)}>
            <button className={btn}>{survey.resultsPublic ? "Hide results" : "Make results public"}</button>
          </form>
          <Link href={`/s/${survey.slug}/results`} className={btn} target="_blank">
            {survey.resultsPublic ? "Open results page ↗" : "Preview results ↗"}
          </Link>
          <Link href={`/admin/surveys/${survey.id}/edit`} className={btn}>
            Edit questions
          </Link>
          <form action={deleteSurveyAction.bind(null, survey.id)} className="ml-auto">
            <ConfirmButton
              message={`Delete "${survey.title}" and all ${results.totalResponses} votes? This can't be undone.`}
              className={`${btn} text-red-600`}
            >
              Delete survey
            </ConfirmButton>
          </form>
        </div>
        {survey.status === "draft" && (
          <p className="mt-3 text-sm text-zinc-500">
            Draft: voters can&apos;t see it yet. Use &ldquo;Open voting&rdquo; when the questions are ready.
          </p>
        )}
      </div>

      <section>
        <h2 className="text-lg font-semibold">
          Results <span className="font-normal text-zinc-500">· {results.totalResponses} votes</span>
        </h2>
        <div className="mt-4 grid gap-4 sm:grid-cols-2">
          {results.questions.map((q) => (
            <div key={q.id} className="rounded-xl border border-zinc-200 bg-white p-4">
              <p className="font-medium">{q.text}</p>
              <table className="mt-2 w-full text-sm">
                <tbody>
                  {q.options.map((o) => (
                    <tr key={o.id}>
                      <td className="py-0.5">{o.label}</td>
                      <td className="text-right tabular-nums">{o.votes}</td>
                      <td className="w-14 text-right tabular-nums text-zinc-500">
                        {results.totalResponses ? Math.round((o.votes / results.totalResponses) * 100) : 0}%
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          ))}
        </div>
      </section>

      <section className="grid gap-6 sm:grid-cols-2">
        <div>
          <h2 className="text-lg font-semibold">Voted ({voters.voted.length})</h2>
          <p className="text-sm text-zinc-500">
            Who has voted, never what they picked. Reset a vote if someone used another person&apos;s email.
          </p>
          <ul className="mt-3 divide-y divide-zinc-200 rounded-xl border border-zinc-200 bg-white text-sm">
            {voters.voted.map((v) => (
              <li key={v.responseId} className="flex items-center gap-2 px-3 py-2">
                <span className="flex-1 truncate">{v.name ? `${v.name} · ${v.email}` : v.email}</span>
                <form action={resetVote.bind(null, survey.id, v.responseId)}>
                  <ConfirmButton
                    message={`Delete the vote from ${v.email}? They will be able to vote again.`}
                    className="text-red-600 hover:underline"
                  >
                    Reset
                  </ConfirmButton>
                </form>
              </li>
            ))}
            {voters.voted.length === 0 && <li className="px-3 py-2 text-zinc-500">No votes yet.</li>}
          </ul>
        </div>
        <div>
          <h2 className="text-lg font-semibold">Not voted yet ({voters.notVoted.length})</h2>
          <ul className="mt-3 divide-y divide-zinc-200 rounded-xl border border-zinc-200 bg-white text-sm">
            {voters.notVoted.map((v) => (
              <li key={v.email} className="truncate px-3 py-2 text-zinc-600">
                {v.name ? `${v.name} · ${v.email}` : v.email}
              </li>
            ))}
          </ul>
        </div>
      </section>
    </div>
  );
}
