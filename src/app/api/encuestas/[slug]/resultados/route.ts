import { getResults, getSurveyBySlug } from "@/lib/data";
import { isAdmin } from "@/lib/auth";
import { t } from "@/i18n";

// Polled by the results page. Only totals are returned, never per-voter data.
export async function GET(_req: Request, ctx: RouteContext<"/api/encuestas/[slug]/resultados">) {
  const { slug } = await ctx.params;
  const survey = await getSurveyBySlug(slug);
  if (!survey || (!survey.resultsPublic && !(await isAdmin()))) {
    return Response.json({ error: t.errors.apiNotFound }, { status: 404 });
  }
  return Response.json(await getResults(survey.id), {
    headers: { "Cache-Control": "no-store" },
  });
}
