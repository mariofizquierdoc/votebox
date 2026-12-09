"use server";

import { submitVote } from "@/lib/data";

export type VoteState = { status: "idle" } | { status: "error"; error: string } | { status: "done" };

// No rate limit on voting, on purpose: the office shares one public IP, so a limit would add up
// everyone's mistakes and could block the whole room. If someone votes with a colleague's email,
// the admin resets that vote (see PROJECT_CONTEXT.md, "Decisions after review").
export async function vote(_prev: VoteState, formData: FormData): Promise<VoteState> {
  const picks = new Map<number, number>();
  for (const [name, value] of formData) {
    if (name.startsWith("q_")) picks.set(Number(name.slice(2)), Number(value));
  }

  const result = submitVote(String(formData.get("slug") ?? ""), String(formData.get("email") ?? ""), picks);
  if (!result.ok) return { status: "error", error: result.error };
  return { status: "done" };
}
