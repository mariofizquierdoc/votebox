// SQLite access via Node's built-in driver (node:sqlite, Node >= 24 required by this project).
// Kept free of Next-specific imports and path aliases so scripts/ can import it with plain `node`.
import { DatabaseSync } from "node:sqlite";
import { mkdirSync } from "node:fs";
import { dirname, resolve } from "node:path";

const SCHEMA = `
CREATE TABLE IF NOT EXISTS surveys (
  id             INTEGER PRIMARY KEY,
  slug           TEXT NOT NULL UNIQUE,
  title          TEXT NOT NULL,
  description    TEXT,
  -- Optional text shown below the thank-you line after voting.
  closing_message TEXT,
  status         TEXT NOT NULL DEFAULT 'draft'
                 CHECK (status IN ('draft', 'open', 'closed', 'archived')),
  results_public INTEGER NOT NULL DEFAULT 0,
  -- 1 while the admin runs the TV presentation: the public results link shows "Mira la pantalla".
  presenting     INTEGER NOT NULL DEFAULT 0,
  -- Visual theme id (src/themes/index.ts). Validated in code, so new themes need no migration.
  theme          TEXT NOT NULL DEFAULT 'medec',
  created_at     TEXT NOT NULL DEFAULT (datetime('now'))
);

CREATE TABLE IF NOT EXISTS questions (
  id        INTEGER PRIMARY KEY,
  survey_id INTEGER NOT NULL REFERENCES surveys(id) ON DELETE CASCADE,
  text      TEXT NOT NULL,
  -- Optional longer text shown below the question heading.
  description TEXT,
  position  INTEGER NOT NULL
);

CREATE TABLE IF NOT EXISTS options (
  id          INTEGER PRIMARY KEY,
  question_id INTEGER NOT NULL REFERENCES questions(id) ON DELETE CASCADE,
  label       TEXT NOT NULL,
  position    INTEGER NOT NULL
);

-- Global allowlist of people who may vote (the company roster), reused by every survey.
CREATE TABLE IF NOT EXISTS voters (
  id         INTEGER PRIMARY KEY,
  email      TEXT NOT NULL UNIQUE,
  name       TEXT,
  created_at TEXT NOT NULL DEFAULT (datetime('now'))
);

-- One row per person per survey. Deleting it removes their answers (admin "reset vote").
CREATE TABLE IF NOT EXISTS responses (
  id         INTEGER PRIMARY KEY,
  survey_id  INTEGER NOT NULL REFERENCES surveys(id) ON DELETE CASCADE,
  email      TEXT NOT NULL,
  created_at TEXT NOT NULL DEFAULT (datetime('now')),
  UNIQUE (survey_id, email)
);

CREATE TABLE IF NOT EXISTS answers (
  response_id INTEGER NOT NULL REFERENCES responses(id) ON DELETE CASCADE,
  question_id INTEGER NOT NULL REFERENCES questions(id) ON DELETE CASCADE,
  option_id   INTEGER NOT NULL REFERENCES options(id) ON DELETE CASCADE,
  PRIMARY KEY (response_id, question_id)
);

CREATE INDEX IF NOT EXISTS idx_questions_survey ON questions(survey_id, position);
CREATE INDEX IF NOT EXISTS idx_options_question ON options(question_id, position);
CREATE INDEX IF NOT EXISTS idx_answers_option   ON answers(option_id);
`;

// Versioned migrations for databases created before a schema change (CREATE TABLE IF NOT EXISTS never
// alters an existing table). MIGRATIONS[i] upgrades PRAGMA user_version i → i + 1. Each one must be
// idempotent: on a fresh database SCHEMA already has the final shape.
const MIGRATIONS: ((db: DatabaseSync) => void)[] = [
  // 1: per-survey theme
  (db) => {
    if (!hasColumn(db, "surveys", "theme")) {
      db.exec("ALTER TABLE surveys ADD COLUMN theme TEXT NOT NULL DEFAULT 'medec'");
    }
  },
  // 2: optional closing message on the thank-you screen
  (db) => {
    if (!hasColumn(db, "surveys", "closing_message")) {
      db.exec("ALTER TABLE surveys ADD COLUMN closing_message TEXT");
    }
  },
  // 3: TV presentation in progress
  (db) => {
    if (!hasColumn(db, "surveys", "presenting")) {
      db.exec("ALTER TABLE surveys ADD COLUMN presenting INTEGER NOT NULL DEFAULT 0");
    }
  },
  // 4: optional description per question
  (db) => {
    if (!hasColumn(db, "questions", "description")) {
      db.exec("ALTER TABLE questions ADD COLUMN description TEXT");
    }
  },
];
export const SCHEMA_VERSION = MIGRATIONS.length;

function hasColumn(db: DatabaseSync, table: string, column: string): boolean {
  return db.prepare(`PRAGMA table_info(${table})`).all().some((c) => c.name === column);
}

function migrate(db: DatabaseSync): void {
  let version = Number(db.prepare("PRAGMA user_version").get()?.user_version ?? 0);
  while (version < MIGRATIONS.length) {
    const next = version + 1;
    tx(db, () => {
      MIGRATIONS[version](db);
      db.exec(`PRAGMA user_version = ${next}`);
    });
    version = next;
  }
}

export function openDb(path = process.env.DATABASE_PATH ?? "data/votebox.db"): DatabaseSync {
  const file = resolve(/*turbopackIgnore: true*/ path);
  mkdirSync(dirname(file), { recursive: true });
  const db = new DatabaseSync(file);
  db.exec("PRAGMA journal_mode = WAL; PRAGMA foreign_keys = ON; PRAGMA busy_timeout = 5000;");
  db.exec(SCHEMA);
  migrate(db);
  return db;
}

// One connection per process; survives dev hot reloads. The connection may predate a code change
// that added a migration (dev server kept running), so pending migrations are applied here too.
const g = globalThis as unknown as { __voteboxDb?: DatabaseSync; __voteboxSchema?: number };
export function getDb(): DatabaseSync {
  const db = (g.__voteboxDb ??= openDb());
  if (g.__voteboxSchema !== SCHEMA_VERSION) {
    migrate(db);
    g.__voteboxSchema = SCHEMA_VERSION;
  }
  return db;
}

/** Runs fn inside a transaction. node:sqlite has no transaction helper. */
export function tx<T>(db: DatabaseSync, fn: () => T): T {
  db.exec("BEGIN IMMEDIATE");
  try {
    const result = fn();
    db.exec("COMMIT");
    return result;
  } catch (err) {
    db.exec("ROLLBACK");
    throw err;
  }
}

export function normalizeEmail(raw: string): string {
  return raw.trim().toLowerCase();
}
