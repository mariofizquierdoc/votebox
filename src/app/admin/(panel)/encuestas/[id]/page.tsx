import { Suspense } from "react";
import Link from "next/link";
import { notFound } from "next/navigation";
import { requireAdmin } from "@/lib/auth";
import { getResults, getSurveyById, getVoterStatus, type SurveyStatus } from "@/lib/data";
import {
  changeStatus,
  deleteSurveyAction,
  endPresentation,
  resetVote,
  toggleResultsPublic,
} from "../../../actions";
import { ConfirmButton } from "../../confirm-button";
import { CopyLink } from "../../copy-link";
import { StatusBadge, ThemeBadge } from "../../status-badge";
import { routes } from "@/lib/routes";
import { formatNumber, formatPercent, t } from "@/i18n";

const m = t.admin.survey;

export default function SurveyAdminPage({ params }: PageProps<"/admin/encuestas/[id]">) {
  return (
    <Suspense fallback={<p className="text-vb-muted">{t.common.loading}</p>}>
      <SurveyAdmin params={params} />
    </Suspense>
  );
}

const NEXT_STATUS: Partial<Record<SurveyStatus, { to: SurveyStatus; label: string }[]>> = {
  draft: [{ to: "open", label: m.openVoting }],
  open: [{ to: "closed", label: m.closeVoting }],
  closed: [
    { to: "open", label: m.reopenVoting },
    { to: "archived", label: m.archive },
  ],
  archived: [{ to: "closed", label: m.unarchive }],
};

async function SurveyAdmin({ params }: { params: PageProps<"/admin/encuestas/[id]">["params"] }) {
  await requireAdmin();
  const id = Number((await params).id);
  const survey = Number.isInteger(id) ? await getSurveyById(id) : null;
  if (!survey) notFound();
  const [results, voters] = await Promise.all([getResults(survey.id), getVoterStatus(survey.id)]);

  const btn = "rounded-lg border border-vb-border bg-white px-3 py-1.5 text-sm font-medium hover:bg-vb-option-hover";

  return (
    <div className="space-y-10">
      <div>
        <div className="flex items-center gap-3">
          <h1 className="text-2xl font-bold text-vb-heading">{survey.title}</h1>
          <StatusBadge status={survey.status} />
          <ThemeBadge theme={survey.theme} />
        </div>
        <div className="mt-4 max-w-3xl space-y-3">
          <CopyLink
            label={m.votingLink}
            path={routes.vote(survey.slug)}
            note={survey.status === "draft" ? m.draftLinkNote : undefined}
          />
          <CopyLink
            label={m.resultsLink}
            path={routes.results(survey.slug)}
            note={survey.resultsPublic ? undefined : m.privateResultsNote}
          />
        </div>
        <div className="mt-4 flex flex-wrap gap-2">
          {NEXT_STATUS[survey.status]?.map((s) => (
            <form key={s.to} action={changeStatus.bind(null, survey.id, s.to)}>
              <button className={btn}>{s.label}</button>
            </form>
          ))}
          <form action={toggleResultsPublic.bind(null, survey.id, !survey.resultsPublic)}>
            <button className={btn}>{survey.resultsPublic ? m.hideResults : m.makePublic}</button>
          </form>
          <Link href={routes.results(survey.slug)} className={btn} target="_blank">
            {survey.resultsPublic ? m.openResults : m.previewResults}
          </Link>
          <Link href={routes.admin.present(survey.id)} className={btn} target="_blank">
            {m.present}
          </Link>
          <Link href={routes.admin.editSurvey(survey.id)} className={btn}>
            {m.edit}
          </Link>
          <form action={deleteSurveyAction.bind(null, survey.id)} className="ml-auto">
            <ConfirmButton
              message={m.confirmDelete(survey.title, results.totalResponses)}
              className={`${btn} text-red-600`}
            >
              {m.delete}
            </ConfirmButton>
          </form>
        </div>
        {survey.presenting && (
          <div className="mt-3 flex flex-wrap items-center gap-3 rounded-lg border border-amber-200 bg-amber-50 px-3 py-2 text-sm text-amber-900">
            <span className="flex-1">{m.presentingNow}</span>
            <form action={endPresentation.bind(null, survey.id)}>
              <button className={btn}>{m.endPresentation}</button>
            </form>
          </div>
        )}
        {survey.status === "draft" && (
          <p className="mt-3 text-sm text-vb-muted">
            {m.draftHint}
          </p>
        )}
      </div>

      <section>
        <h2 className="text-lg font-semibold">
          {m.results} <span className="font-normal text-vb-muted">· {t.results.votes(results.totalResponses)}</span>
        </h2>
        <div className="mt-4 grid gap-4 sm:grid-cols-2">
          {results.questions.map((q) => (
            <div key={q.id} className="rounded-xl border border-vb-border bg-white p-4">
              <p className="font-medium">{q.text}</p>
              {q.description && (
                <p className="mt-0.5 whitespace-pre-line text-sm text-vb-muted [overflow-wrap:anywhere]">
                  {q.description}
                </p>
              )}
              <table className="mt-2 w-full text-sm">
                <tbody>
                  {q.options.map((o) => (
                    <tr key={o.id}>
                      <td className="py-0.5">{o.label}</td>
                      <td className="text-right tabular-nums">{formatNumber(o.votes)}</td>
                      <td className="w-14 text-right tabular-nums text-vb-muted">
                        {formatPercent(results.totalResponses ? o.votes / results.totalResponses : 0)}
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
          <h2 className="text-lg font-semibold">{m.voted(voters.voted.length)}</h2>
          <p className="text-sm text-vb-muted">
            {m.votedHint}
          </p>
          <ul className="mt-3 divide-y divide-vb-border rounded-xl border border-vb-border bg-white text-sm">
            {voters.voted.map((v) => (
              <li key={v.responseId} className="flex items-center gap-2 px-3 py-2">
                <span className="flex-1 truncate">{v.name ? `${v.name} · ${v.email}` : v.email}</span>
                <form action={resetVote.bind(null, survey.id, v.responseId)}>
                  <ConfirmButton
                    message={m.confirmReset(v.email)}
                    className="text-red-600 hover:underline"
                  >
                    {m.reset}
                  </ConfirmButton>
                </form>
              </li>
            ))}
            {voters.voted.length === 0 && <li className="px-3 py-2 text-vb-muted">{m.noVotes}</li>}
          </ul>
        </div>
        <div>
          <h2 className="text-lg font-semibold">{m.notVoted(voters.notVoted.length)}</h2>
          <ul className="mt-3 divide-y divide-vb-border rounded-xl border border-vb-border bg-white text-sm">
            {voters.notVoted.map((v) => (
              <li key={v.email} className="truncate px-3 py-2 text-vb-muted">
                {v.name ? `${v.name} · ${v.email}` : v.email}
              </li>
            ))}
          </ul>
        </div>
      </section>
    </div>
  );
}
