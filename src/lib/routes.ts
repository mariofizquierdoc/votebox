// Every URL in the app, in one place. Paths are in Spanish.
export const routes = {
  home: "/",
  vote: (slug: string) => `/encuesta/${slug}`,
  results: (slug: string) => `/encuesta/${slug}/resultados`,
  admin: {
    home: "/admin",
    login: "/admin/acceso",
    newSurvey: "/admin/encuestas/nueva",
    survey: (id: number) => `/admin/encuestas/${id}`,
    editSurvey: (id: number) => `/admin/encuestas/${id}/editar`,
    present: (id: number) => `/admin/presentar/${id}`,
    voters: "/admin/votantes",
  },
  api: {
    results: (slug: string) => `/api/encuestas/${encodeURIComponent(slug)}/resultados`,
  },
};
