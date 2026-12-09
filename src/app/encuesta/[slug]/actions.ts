"use server";

import { submitVote } from "@/lib/data";
import { clientIp, recordFailure, tooManyFailures } from "@/lib/rate-limit";
import { t } from "@/i18n";

export type VoteState = { status: "idle" } | { status: "error"; error: string } | { status: "done" };

const MAX_FAILURES = 15;
const WINDOW_MS = 15 * 60 * 1000;

export async function vote(_prev: VoteState, formData: FormData): Promise<VoteState> {
  const key = `vote:${await clientIp()}`;
  if (tooManyFailures(key, MAX_FAILURES)) {
    return { status: "error", error: t.errors.tooManyVoteAttempts };
  }

  const picks = new Map<number, number>();
  for (const [name, value] of formData) {
    if (name.startsWith("q_")) picks.set(Number(name.slice(2)), Number(value));
  }

  const result = submitVote(String(formData.get("slug") ?? ""), String(formData.get("email") ?? ""), picks);
  if (!result.ok) {
    recordFailure(key, WINDOW_MS);
    return { status: "error", error: result.error };
  }
  return { status: "done" };
}
