// Seeds example surveys (one per theme) and a sample voter list. Safe to re-run (skips existing slugs/emails).
// Usage: npm run db:seed
import { openDb, tx } from "../src/lib/db.ts";
import { routes } from "../src/lib/routes.ts";

const db = openDb();

const people = ["Mark", "Allan", "Ana"];
const surveys = [
  {
    slug: "premios-oficina",
    title: "Premios de la Oficina 2026",
    description: "Vota por tus compañeros. ¡Los resultados se revelan en la fiesta!",
    closingMessage: "Los resultados se anuncian en la fiesta de fin de año.",
    theme: "medec",
    questions: [
      ["¿Quién toma más café?", "Para quien vive pegado a la cafetera.\nUna taza nunca es suficiente."],
      ["¿Quién come más?"],
      ["¿Quién siempre llega tarde a las reuniones?"],
    ],
  },
  {
    slug: "sunset-match-point",
    title: "Match Point: Sunset Celebration",
    description: "Nos ganamos este momento. ¡Vota por los campeones del 2026!",
    closingMessage: "¡Nos vemos en la fiesta!\nLos ganadores se anuncian al final de la noche.",
    theme: "sunset-match-point",
    questions: [
      [
        "El ace del buen humor",
        "Para quien siempre tiene una ocurrencia o un chiste bajo la manga. Su especialidad es sacar sonrisas y convertir cualquier momento en una buena anécdota.",
      ],
      ["¿Quién se lleva el premio a mejor outfit?"],
      ["¿Quién será el alma de la fiesta?"],
    ],
  },
];
const voters = [
  ["mark@example.com", "Mark"],
  ["allan@example.com", "Allan"],
  ["ana@example.com", "Ana"],
];

tx(db, () => {
  const addVoter = db.prepare("INSERT OR IGNORE INTO voters (email, name) VALUES (?, ?)");
  for (const [email, name] of voters) addVoter.run(email, name);

  const addSurvey = db.prepare(
    "INSERT INTO surveys (slug, title, description, closing_message, theme, status) VALUES (?, ?, ?, ?, ?, 'open')",
  );
  const addQuestion = db.prepare(
    "INSERT INTO questions (survey_id, text, description, position) VALUES (?, ?, ?, ?)",
  );
  const addOption = db.prepare("INSERT INTO options (question_id, label, position) VALUES (?, ?, ?)");

  for (const survey of surveys) {
    if (db.prepare("SELECT 1 FROM surveys WHERE slug = ?").get(survey.slug)) {
      console.log(`Survey "${survey.slug}" already exists, skipping.`);
      continue;
    }
    const { lastInsertRowid: surveyId } = addSurvey.run(
      survey.slug,
      survey.title,
      survey.description,
      survey.closingMessage,
      survey.theme,
    );
    survey.questions.forEach(([text, description], qi) => {
      const { lastInsertRowid: questionId } = addQuestion.run(surveyId, text, description ?? null, qi);
      people.forEach((label, oi) => addOption.run(questionId, label, oi));
    });
    console.log(`Created survey "${survey.title}" (${survey.theme}) → ${routes.vote(survey.slug)}`);
  }
});

console.log(`Voter list: ${voters.map(([e]) => e).join(", ")}`);
