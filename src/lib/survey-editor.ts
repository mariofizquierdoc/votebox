import "server-only";
import { connection } from "next/server";
import { getDb, tx } from "./db";
import { t } from "@/i18n";
import { isThemeId, themeOrDefault, type ThemeId } from "@/themes";
import { CLOSING_MESSAGE_MAX, QUESTION_DESCRIPTION_MAX } from "./limits";

const err = t.errors.editor;

// Create / edit / delete surveys. The editor sends the whole survey at once; we diff it against the DB.
// Rule: once a survey has votes, its structure is locked (no adding/removing questions or options),
// because that would orphan or invalidate existing answers. Text edits and reordering stay allowed.

export type SurveyDraft = {
  title: string;
  slug: string;
  description: string;
  /** Shown below the thank-you line after voting. Text only, so editable after votes too. */
  closingMessage: string;
  /** Visual only, so it can change even after votes (unlike the questions). */
  theme: ThemeId;
  questions: {
    id?: number; // absent = new
    text: string;
    /** Optional longer text below the heading. Text only, so editable after votes too. */
    description: string;
    options: { id?: number; label: string }[];
  }[];
};

export type SaveResult = { ok: true; id: number } | { ok: false; error: string };

export const SLUG_PATTERN = /^[a-z0-9]+(?:-[a-z0-9]+)*$/;

export async function getSurveyDraft(
  id: number,
): Promise<{ draft: SurveyDraft; responses: number } | null> {
  await connection();
  const db = getDb();
  const s = db.prepare("SELECT slug, title, description, closing_message, theme FROM surveys WHERE id = ?").get(id);
  if (!s) return null;
  const rows = db
    .prepare(
      `SELECT q.id AS qid, q.text, q.description, o.id AS oid, o.label
       FROM questions q LEFT JOIN options o ON o.question_id = q.id
       WHERE q.survey_id = ? ORDER BY q.position, q.id, o.position, o.id`,
    )
    .all(id);
  const questions = new Map<number, SurveyDraft["questions"][number]>();
  for (const r of rows) {
    const qid = Number(r.qid);
    if (!questions.has(qid)) {
      const description = r.description == null ? "" : String(r.description);
      questions.set(qid, { id: qid, text: String(r.text), description, options: [] });
    }
    if (r.oid != null) questions.get(qid)!.options.push({ id: Number(r.oid), label: String(r.label) });
  }
  const responses = Number(
    db.prepare("SELECT COUNT(*) AS n FROM responses WHERE survey_id = ?").get(id)?.n ?? 0,
  );
  return {
    draft: {
      title: String(s.title),
      slug: String(s.slug),
      description: s.description == null ? "" : String(s.description),
      closingMessage: s.closing_message == null ? "" : String(s.closing_message),
      theme: themeOrDefault(s.theme),
      questions: [...questions.values()],
    },
    responses,
  };
}

/** Free text where line breaks matter: normalises them to \n and trims. */
const multiline = (value: unknown): string => String(value ?? "").replace(/\r\n?/g, "\n").trim();

/** Trims everything and checks the shape. Returns an error message or the cleaned draft. */
function clean(input: SurveyDraft): SurveyDraft | string {
  const title = String(input.title ?? "").trim();
  const slug = String(input.slug ?? "").trim().toLowerCase();
  if (!title) return err.titleRequired;
  if (!SLUG_PATTERN.test(slug)) return err.slugInvalid;
  if (!isThemeId(input.theme)) return err.themeInvalid;
  const closingMessage = multiline(input.closingMessage);
  if (closingMessage.length > CLOSING_MESSAGE_MAX) return err.closingMessageTooLong(CLOSING_MESSAGE_MAX);
  if (!Array.isArray(input.questions) || input.questions.length === 0) return err.noQuestions;

  const questions: SurveyDraft["questions"] = [];
  for (const [i, q] of input.questions.entries()) {
    const text = String(q.text ?? "").trim();
    if (!text) return err.questionEmpty(i + 1);
    const description = multiline(q.description);
    if (description.length > QUESTION_DESCRIPTION_MAX) {
      return err.questionDescriptionTooLong(i + 1, QUESTION_DESCRIPTION_MAX);
    }
    const options = (Array.isArray(q.options) ? q.options : []).map((o) => ({
      id: o.id == null ? undefined : Number(o.id),
      label: String(o.label ?? "").trim(),
    }));
    if (options.some((o) => !o.label)) return err.optionEmpty(i + 1);
    if (options.length < 2) return err.tooFewOptions(i + 1);
    const labels = new Set(options.map((o) => o.label.toLowerCase()));
    if (labels.size !== options.length) return err.duplicateOption(i + 1);
    questions.push({ id: q.id == null ? undefined : Number(q.id), text, description, options });
  }
  return {
    title,
    slug,
    description: String(input.description ?? "").trim(),
    closingMessage,
    theme: input.theme,
    questions,
  };
}

export function saveSurvey(input: SurveyDraft, surveyId?: number): SaveResult {
  const draft = clean(input);
  if (typeof draft === "string") return { ok: false, error: draft };
  const db = getDb();

  const slugOwner = db.prepare("SELECT id FROM surveys WHERE slug = ?").get(draft.slug);
  if (slugOwner && Number(slugOwner.id) !== surveyId) {
    return { ok: false, error: err.slugTaken(draft.slug) };
  }

  class Invalid extends Error {}
  try {
    const id = tx(db, () => {
      let id: number;
      if (surveyId === undefined) {
        id = Number(
          db
            .prepare(
              "INSERT INTO surveys (slug, title, description, closing_message, theme) VALUES (?, ?, ?, ?, ?)",
            )
            .run(draft.slug, draft.title, draft.description || null, draft.closingMessage || null, draft.theme)
            .lastInsertRowid,
        );
      } else {
        id = surveyId;
        const res = db
          .prepare(
            "UPDATE surveys SET slug = ?, title = ?, description = ?, closing_message = ?, theme = ? WHERE id = ?",
          )
          .run(draft.slug, draft.title, draft.description || null, draft.closingMessage || null, draft.theme, id);
        if (res.changes === 0) throw new Invalid(t.errors.surveyNotFound);
      }

      const hasVotes = !!db.prepare("SELECT 1 FROM responses WHERE survey_id = ? LIMIT 1").get(id);

      // Existing questions/options of this survey, to verify submitted ids belong to it.
      const existingQ = new Set(
        db.prepare("SELECT id FROM questions WHERE survey_id = ?").all(id).map((r) => Number(r.id)),
      );
      const optionsOf = (qid: number) =>
        new Set(db.prepare("SELECT id FROM options WHERE question_id = ?").all(qid).map((r) => Number(r.id)));

      const keptQ = new Set(draft.questions.flatMap((q) => (q.id === undefined ? [] : [q.id])));
      for (const qid of keptQ) if (!existingQ.has(qid)) throw new Invalid(err.changedElsewhere);
      const removedQ = [...existingQ].filter((qid) => !keptQ.has(qid));
      if (hasVotes && (removedQ.length > 0 || draft.questions.some((q) => q.id === undefined))) {
        throw new Invalid(err.lockedQuestions);
      }
      const delQ = db.prepare("DELETE FROM questions WHERE id = ?");
      for (const qid of removedQ) delQ.run(qid);

      const insQ = db.prepare(
        "INSERT INTO questions (survey_id, text, description, position) VALUES (?, ?, ?, ?)",
      );
      const updQ = db.prepare("UPDATE questions SET text = ?, description = ?, position = ? WHERE id = ?");
      const insO = db.prepare("INSERT INTO options (question_id, label, position) VALUES (?, ?, ?)");
      const updO = db.prepare("UPDATE options SET label = ?, position = ? WHERE id = ?");
      const delO = db.prepare("DELETE FROM options WHERE id = ?");

      draft.questions.forEach((q, qPos) => {
        let qid: number;
        let existingO = new Set<number>();
        if (q.id === undefined) {
          qid = Number(insQ.run(id, q.text, q.description || null, qPos).lastInsertRowid);
        } else {
          qid = q.id;
          updQ.run(q.text, q.description || null, qPos, qid);
          existingO = optionsOf(qid);
        }
        const keptO = new Set(q.options.flatMap((o) => (o.id === undefined ? [] : [o.id])));
        for (const oid of keptO) if (!existingO.has(oid)) throw new Invalid(err.changedElsewhere);
        const removedO = [...existingO].filter((oid) => !keptO.has(oid));
        if (hasVotes && (removedO.length > 0 || q.options.some((o) => o.id === undefined))) {
          throw new Invalid(err.lockedOptions);
        }
        for (const oid of removedO) delO.run(oid);
        q.options.forEach((o, oPos) => {
          if (o.id === undefined) insO.run(qid, o.label, oPos);
          else updO.run(o.label, oPos, o.id);
        });
      });
      return id;
    });
    return { ok: true, id };
  } catch (err) {
    if (err instanceof Invalid) return { ok: false, error: err.message };
    throw err;
  }
}

/** Deletes the survey with its questions, options, responses and answers (ON DELETE CASCADE). */
export function deleteSurvey(id: number): void {
  getDb().prepare("DELETE FROM surveys WHERE id = ?").run(id);
}
