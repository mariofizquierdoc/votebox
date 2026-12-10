import { getResults, getSurveyBySlug, type ResultsFeed } from "@/lib/data";
import { isAdmin } from "@/lib/auth";
import { t } from "@/i18n";

// Polled by the results page and the TV presentation. Only totals are returned, never per-voter data.
// While the admin presents on the TV, everyone else gets { presenting: true } and no numbers,
// so nobody can peek at the winners before they're revealed.
export async function GET(_req: Request, ctx: RouteContext<"/api/encuestas/[slug]/resultados">) {
  const { slug } = await ctx.params;
  const survey = await getSurveyBySlug(slug);
  const admin = survey ? await isAdmin() : false;
  if (!survey || (!survey.resultsPublic && !survey.presenting && !admin)) {
    return Response.json({ error: t.errors.apiNotFound }, { status: 404 });
  }
  const body: ResultsFeed = survey.presenting && !admin ? { presenting: true } : await getResults(survey.id);
  return Response.json(body, { headers: { "Cache-Control": "no-store" } });
}
