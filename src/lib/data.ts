import "server-only";
import { connection } from "next/server";
import { getDb, normalizeEmail, tx } from "./db";
import { t } from "@/i18n";
import { themeOrDefault, type ThemeId } from "@/themes";

// node:sqlite is synchronous: every read awaits connection() first so it runs per request,
// not once at build time (see Next docs: functions/connection "Synchronous database drivers").

export type SurveyStatus = "draft" | "open" | "closed" | "archived";

export type Survey = {
  id: number;
  slug: string;
  title: string;
  description: string | null;
  /** Shown below the thank-you line after voting. */
  closingMessage: string | null;
  status: SurveyStatus;
  resultsPublic: boolean;
  /** The admin is running the TV presentation: the public results link waits ("Mira la pantalla"). */
  presenting: boolean;
  theme: ThemeId;
};

export type Question = {
  id: number;
  text: string;
  /** Optional longer text shown below the question heading. */
  description: string | null;
  options: { id: number; label: string }[];
};

export type Results = {
  totalResponses: number;
  questions: {
    id: number;
    text: string;
    description: string | null;
    options: { id: number; label: string; votes: number }[];
  }[];
};

/** What the polled results feed returns: totals, or only "presenting" while the TV reveal runs. */
export type ResultsFeed = (Results & { presenting?: false }) | { presenting: true };

type Row = Record<string, unknown>;

function toSurvey(row: Row): Survey {
  return {
    id: Number(row.id),
    slug: String(row.slug),
    title: String(row.title),
    description: row.description == null ? null : String(row.description),
    closingMessage: row.closing_message == null ? null : String(row.closing_message),
    status: row.status as SurveyStatus,
    resultsPublic: Number(row.results_public) === 1,
    presenting: Number(row.presenting) === 1,
    theme: themeOrDefault(row.theme),
  };
}

const descriptionOf = (row: Row): string | null => (row.description == null ? null : String(row.description));

// ---------- Surveys ----------

export async function getSurveyBySlug(slug: string): Promise<Survey | null> {
  await connection();
  const row = getDb().prepare("SELECT * FROM surveys WHERE slug = ?").get(slug);
  return row ? toSurvey(row) : null;
}

export async function getSurveyById(id: number): Promise<Survey | null> {
  await connection();
  const row = getDb().prepare("SELECT * FROM surveys WHERE id = ?").get(id);
  return row ? toSurvey(row) : null;
}

export async function listSurveys(): Promise<(Survey & { responses: number })[]> {
  await connection();
  return getDb()
    .prepare(
      `SELECT s.*, (SELECT COUNT(*) FROM responses r WHERE r.survey_id = s.id) AS responses
       FROM surveys s ORDER BY s.created_at DESC, s.id DESC`,
    )
    .all()
    .map((row) => ({ ...toSurvey(row), responses: Number(row.responses) }));
}

export async function getQuestions(surveyId: number): Promise<Question[]> {
  await connection();
  const rows = getDb()
    .prepare(
      `SELECT q.id AS qid, q.text, q.description, o.id AS oid, o.label
       FROM questions q JOIN options o ON o.question_id = q.id
       WHERE q.survey_id = ?
       ORDER BY q.position, q.id, o.position, o.id`,
    )
    .all(surveyId);
  const byId = new Map<number, Question>();
  for (const r of rows) {
    const qid = Number(r.qid);
    if (!byId.has(qid)) byId.set(qid, { id: qid, text: String(r.text), description: descriptionOf(r), options: [] });
    byId.get(qid)!.options.push({ id: Number(r.oid), label: String(r.label) });
  }
  return [...byId.values()];
}

/** Totals per option. Counts only, never who picked what. */
export async function getResults(surveyId: number): Promise<Results> {
  await connection();
  const db = getDb();
  const total = db.prepare("SELECT COUNT(*) AS n FROM responses WHERE survey_id = ?").get(surveyId);
  const rows = db
    .prepare(
      `SELECT q.id AS qid, q.text, q.description, o.id AS oid, o.label, COUNT(a.option_id) AS votes
       FROM questions q
       JOIN options o ON o.question_id = q.id
       LEFT JOIN answers a ON a.option_id = o.id
       WHERE q.survey_id = ?
       GROUP BY q.id, o.id
       ORDER BY q.position, q.id, o.position, o.id`,
    )
    .all(surveyId);
  const byId = new Map<number, Results["questions"][number]>();
  for (const r of rows) {
    const qid = Number(r.qid);
    if (!byId.has(qid)) byId.set(qid, { id: qid, text: String(r.text), description: descriptionOf(r), options: [] });
    byId.get(qid)!.options.push({ id: Number(r.oid), label: String(r.label), votes: Number(r.votes) });
  }
  return { totalResponses: Number(total?.n ?? 0), questions: [...byId.values()] };
}

// ---------- Voting ----------

export type VoteResult =
  | { ok: true }
  | { ok: false; error: string };

type Eligibility = { ok: true; surveyId: number; email: string } | { ok: false; error: string };

/** Can this email vote in this survey right now? Shared by the email step and the final submit. */
function eligibility(db: ReturnType<typeof getDb>, slug: string, rawEmail: string): Eligibility {
  const email = normalizeEmail(rawEmail);
  if (!email) return { ok: false, error: t.errors.enterEmail };

  const survey = db.prepare("SELECT id, status FROM surveys WHERE slug = ?").get(slug);
  if (!survey) return { ok: false, error: t.errors.surveyNotFound };
  if (survey.status !== "open") return { ok: false, error: t.errors.surveyNotOpen };
  const surveyId = Number(survey.id);

  if (!db.prepare("SELECT 1 FROM voters WHERE email = ?").get(email)) {
    return { ok: false, error: t.errors.notOnList };
  }
  if (db.prepare("SELECT 1 FROM responses WHERE survey_id = ? AND email = ?").get(surveyId, email)) {
    return { ok: false, error: t.errors.alreadyVoted };
  }
  return { ok: true, surveyId, email };
}

/** Email step of the voting flow: checked before any question is shown. */
export function checkVoter(slug: string, rawEmail: string): VoteResult {
  const result = eligibility(getDb(), slug, rawEmail);
  return result.ok ? { ok: true } : result;
}

export function submitVote(
  slug: string,
  rawEmail: string,
  picks: Map<number, number>, // questionId -> optionId
): VoteResult {
  const db = getDb();
  const eligible = eligibility(db, slug, rawEmail);
  if (!eligible.ok) return eligible;
  const { surveyId, email } = eligible;

  // Every question must be answered with one of its own options.
  const valid = db
    .prepare(
      `SELECT q.id AS qid, o.id AS oid FROM questions q JOIN options o ON o.question_id = q.id
       WHERE q.survey_id = ?`,
    )
    .all(surveyId);
  const optionsByQuestion = new Map<number, Set<number>>();
  for (const r of valid) {
    const qid = Number(r.qid);
    if (!optionsByQuestion.has(qid)) optionsByQuestion.set(qid, new Set());
    optionsByQuestion.get(qid)!.add(Number(r.oid));
  }
  for (const [qid, opts] of optionsByQuestion) {
    const picked = picks.get(qid);
    if (picked === undefined || !opts.has(picked)) {
      return { ok: false, error: t.errors.answerAll };
    }
  }

  try {
    tx(db, () => {
      const res = db
        .prepare("INSERT INTO responses (survey_id, email) VALUES (?, ?)")
        .run(surveyId, email);
      const insert = db.prepare("INSERT INTO answers (response_id, question_id, option_id) VALUES (?, ?, ?)");
      for (const qid of optionsByQuestion.keys()) insert.run(res.lastInsertRowid, qid, picks.get(qid)!);
    });
  } catch (err) {
    if (err instanceof Error && /UNIQUE constraint failed: responses/.test(err.message)) {
      return { ok: false, error: t.errors.alreadyVoted };
    }
    throw err;
  }
  return { ok: true };
}

// ---------- Admin: who voted (never what they picked) ----------

export type VoterStatus = {
  voted: { responseId: number; email: string; name: string | null; votedAt: string }[];
  notVoted: { email: string; name: string | null }[];
};

export async function getVoterStatus(surveyId: number): Promise<VoterStatus> {
  await connection();
  const db = getDb();
  const voted = db
    .prepare(
      `SELECT r.id, r.email, v.name, r.created_at FROM responses r
       LEFT JOIN voters v ON v.email = r.email
       WHERE r.survey_id = ? ORDER BY r.created_at DESC`,
    )
    .all(surveyId)
    .map((r) => ({
      responseId: Number(r.id),
      email: String(r.email),
      name: r.name == null ? null : String(r.name),
      votedAt: String(r.created_at),
    }));
  const notVoted = db
    .prepare(
      `SELECT v.email, v.name FROM voters v
       WHERE NOT EXISTS (SELECT 1 FROM responses r WHERE r.survey_id = ? AND r.email = v.email)
       ORDER BY v.email`,
    )
    .all(surveyId)
    .map((r) => ({ email: String(r.email), name: r.name == null ? null : String(r.name) }));
  return { voted, notVoted };
}

export function deleteResponse(surveyId: number, responseId: number): void {
  getDb().prepare("DELETE FROM responses WHERE id = ? AND survey_id = ?").run(responseId, surveyId);
}

export function setSurveyStatus(surveyId: number, status: SurveyStatus): void {
  getDb().prepare("UPDATE surveys SET status = ? WHERE id = ?").run(status, surveyId);
}

export function setResultsPublic(surveyId: number, value: boolean): void {
  getDb().prepare("UPDATE surveys SET results_public = ? WHERE id = ?").run(value ? 1 : 0, surveyId);
}

export function setPresenting(surveyId: number, value: boolean): void {
  getDb().prepare("UPDATE surveys SET presenting = ? WHERE id = ?").run(value ? 1 : 0, surveyId);
}

/** The TV reached the winners wall: phones stop waiting and see the full results. */
export function finishPresentation(surveyId: number): void {
  getDb().prepare("UPDATE surveys SET presenting = 0, results_public = 1 WHERE id = ?").run(surveyId);
}

// ---------- Admin: voter allowlist ----------

export async function listVoters(): Promise<{ id: number; email: string; name: string | null }[]> {
  await connection();
  return getDb()
    .prepare("SELECT id, email, name FROM voters ORDER BY email")
    .all()
    .map((r) => ({ id: Number(r.id), email: String(r.email), name: r.name == null ? null : String(r.name) }));
}

/**
 * Accepts one voter per line: "email" or "email, Name" (also tab- or semicolon-separated,
 * so a pasted spreadsheet column works). Returns how many were added and which lines were invalid.
 */
export function importVoters(text: string): { added: number; invalid: string[] } {
  const db = getDb();
  const insert = db.prepare(
    `INSERT INTO voters (email, name) VALUES (?, ?)
     ON CONFLICT(email) DO UPDATE SET name = COALESCE(excluded.name, voters.name)`,
  );
  const exists = db.prepare("SELECT 1 FROM voters WHERE email = ?");
  let added = 0;
  const invalid: string[] = [];
  tx(db, () => {
    for (const line of text.split(/\r?\n/)) {
      if (!line.trim()) continue;
      const [rawEmail, ...rest] = line.split(/[,;\t]/);
      const email = normalizeEmail(rawEmail ?? "");
      if (!/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email)) {
        invalid.push(line.trim());
        continue;
      }
      const name = rest.join(" ").trim() || null;
      if (!exists.get(email)) added++;
      insert.run(email, name);
    }
  });
  return { added, invalid };
}

export function removeVoter(id: number): void {
  getDb().prepare("DELETE FROM voters WHERE id = ?").run(id);
}
