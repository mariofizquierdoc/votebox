"use server";

import { revalidatePath } from "next/cache";
import { redirect } from "next/navigation";
import { endSession, requireAdmin, startSession, verifyPassword } from "@/lib/auth";
import {
  deleteResponse,
  finishPresentation,
  importVoters,
  removeVoter,
  setPresenting,
  setResultsPublic,
  setSurveyStatus,
  type SurveyStatus,
} from "@/lib/data";
import { clientIp, recordFailure, tooManyFailures } from "@/lib/rate-limit";
import { routes } from "@/lib/routes";
import { t } from "@/i18n";
import { deleteSurvey, saveSurvey, type SurveyDraft } from "@/lib/survey-editor";

// Every action re-checks the session: server actions are public POST endpoints.

export async function login(_prev: string | null, formData: FormData): Promise<string | null> {
  const key = `login:${await clientIp()}`;
  if (tooManyFailures(key, 5)) return t.errors.tooManyLoginAttempts;
  if (!verifyPassword(String(formData.get("password") ?? ""))) {
    recordFailure(key, 15 * 60 * 1000);
    return t.errors.wrongPassword;
  }
  await startSession();
  redirect(routes.admin.home);
}

export async function logout(): Promise<void> {
  await endSession();
  redirect(routes.admin.login);
}

const STATUSES: SurveyStatus[] = ["draft", "open", "closed", "archived"];

export async function changeStatus(surveyId: number, status: SurveyStatus): Promise<void> {
  await requireAdmin();
  if (!STATUSES.includes(status)) throw new Error("Invalid status");
  setSurveyStatus(surveyId, status);
  revalidatePath("/", "layout");
}

export async function toggleResultsPublic(surveyId: number, value: boolean): Promise<void> {
  await requireAdmin();
  setResultsPublic(surveyId, value);
  revalidatePath("/", "layout");
}

// TV presentation: while it runs, the public results link shows "Mira la pantalla".

export async function startPresentation(surveyId: number): Promise<void> {
  await requireAdmin();
  setPresenting(surveyId, true);
  revalidatePath("/", "layout");
}

/** For a host who quits halfway: phones go back to the normal results rules. */
export async function endPresentation(surveyId: number): Promise<void> {
  await requireAdmin();
  setPresenting(surveyId, false);
  revalidatePath("/", "layout");
}

/** The TV reached the winners wall: end the presentation and make the results public. */
export async function finishPresentationAction(surveyId: number): Promise<void> {
  await requireAdmin();
  finishPresentation(surveyId);
  revalidatePath("/", "layout");
}

/** Removes one person's vote (e.g. someone voted with a colleague's email) so they can vote again. */
export async function resetVote(surveyId: number, responseId: number): Promise<void> {
  await requireAdmin();
  deleteResponse(surveyId, responseId);
  revalidatePath("/", "layout");
}

export type ImportState = { added: number; invalid: string[] } | null;

export async function importVotersAction(_prev: ImportState, formData: FormData): Promise<ImportState> {
  await requireAdmin();
  const result = importVoters(String(formData.get("voters") ?? ""));
  revalidatePath(routes.admin.home, "layout");
  return result;
}

/** Creates (surveyId = null) or updates a survey. Redirects to its admin page on success. */
export async function saveSurveyAction(surveyId: number | null, draft: SurveyDraft): Promise<{ error: string }> {
  await requireAdmin();
  const result = saveSurvey(draft, surveyId ?? undefined);
  if (!result.ok) return { error: result.error };
  revalidatePath("/", "layout");
  redirect(routes.admin.survey(result.id));
}

export async function deleteSurveyAction(surveyId: number): Promise<void> {
  await requireAdmin();
  deleteSurvey(surveyId);
  revalidatePath("/", "layout");
  redirect(routes.admin.home);
}

export async function removeVoterAction(id: number): Promise<void> {
  await requireAdmin();
  removeVoter(id);
  revalidatePath(routes.admin.home, "layout");
}
