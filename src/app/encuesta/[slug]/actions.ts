"use server";

import { checkVoter, submitVote, type VoteResult } from "@/lib/data";

// No rate limit on voting, on purpose: the office shares one public IP, so a limit would add up
// everyone's mistakes and could block the whole room. If someone votes with a colleague's email,
// the admin resets that vote (see PROJECT_CONTEXT.md, "Decisions after review").

/** Email card: is this person allowed to vote (open survey, on the voter list, not voted yet)? */
export async function checkEmailAction(slug: string, email: string): Promise<VoteResult> {
  return checkVoter(String(slug), String(email));
}

/** Last card: records the vote. `answers` is [questionId, optionId] pairs. Everything is re-validated. */
export async function submitVoteAction(
  slug: string,
  email: string,
  answers: [number, number][],
): Promise<VoteResult> {
  const picks = new Map<number, number>();
  for (const pair of Array.isArray(answers) ? answers : []) {
    if (Array.isArray(pair)) picks.set(Number(pair[0]), Number(pair[1]));
  }
  return submitVote(String(slug), String(email), picks);
}
