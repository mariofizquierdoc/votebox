// Seeds an example survey and a sample voter list. Safe to re-run (skips existing slug/emails).
// Usage: npm run db:seed
import { openDb, tx } from "../src/lib/db.ts";

const db = openDb();

const people = ["Mark", "Allan", "Ana"];
const survey = {
  slug: "office-awards",
  title: "Office Awards 2026",
  description: "Vote for your colleagues. Results are revealed at the party!",
  questions: ["Who is the biggest coffee drinker?", "Who is the biggest eater?", "Who is always late to meetings?"],
};
const voters = [
  ["mark@example.com", "Mark"],
  ["allan@example.com", "Allan"],
  ["ana@example.com", "Ana"],
];

tx(db, () => {
  const addVoter = db.prepare("INSERT OR IGNORE INTO voters (email, name) VALUES (?, ?)");
  for (const [email, name] of voters) addVoter.run(email, name);

  if (db.prepare("SELECT 1 FROM surveys WHERE slug = ?").get(survey.slug)) {
    console.log(`Survey "${survey.slug}" already exists, skipping.`);
    return;
  }
  const { lastInsertRowid: surveyId } = db
    .prepare("INSERT INTO surveys (slug, title, description, status) VALUES (?, ?, ?, 'open')")
    .run(survey.slug, survey.title, survey.description);
  const addQuestion = db.prepare("INSERT INTO questions (survey_id, text, position) VALUES (?, ?, ?)");
  const addOption = db.prepare("INSERT INTO options (question_id, label, position) VALUES (?, ?, ?)");
  survey.questions.forEach((text, qi) => {
    const { lastInsertRowid: questionId } = addQuestion.run(surveyId, text, qi);
    people.forEach((label, oi) => addOption.run(questionId, label, oi));
  });
  console.log(`Created survey "${survey.title}" → /s/${survey.slug}`);
});

console.log(`Voter list: ${voters.map(([e]) => e).join(", ")}`);
