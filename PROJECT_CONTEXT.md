# Project handoff: office voting app ("Jotform-style" polls)

This is context from a planning conversation. Use it to continue design and start building.
Nothing has been decided beyond what is written here; open questions are listed at the end.

## Who I am
Mario, senior full stack engineer (React, Node, PHP/Laravel, Python/FastAPI, AWS).
This is a small internal project for my company.

## The idea
Something similar to Jotform, but focused on fun multiple-choice votes:

- **Voters** open a survey link, enter **only their email address** (no login, no password),
  then answer a few multiple-choice questions, e.g.
  - "Who is the biggest coffee drinker?" → Mark / Allan / Ana
  - "Who is the biggest eater?" → Mark / Allan / Ana
  Options are plain text.
- **Admin** (with login) sees a dashboard: total votes, counts and percentages per option, per question.
- **Public results**: admin can show the results to everyone "in a fancy way".

## Constraints / preferences
- Very small app, hosted on AWS.
- Frontend: React.
- Backend: small API with SQLite.
- I already run another project (Sala Libre) on AWS Lightsail, so this can live on the same
  instance or a small one next to it: Nginx serves the React build and proxies `/api` to the backend.
- Not serverless: Lambda + SQLite don't work well together (no persistent disk).

## Proposed design (from the discussion, not final)

### Screens
1. **Voter page** `/encuesta/:slug`: one card at a time (see "Voting flow" below).
2. **Admin** (login): create surveys, questions and options; open/close a survey; see totals, percentages and the response count.
3. **Public results** `/encuesta/:slug/resultados`: animated horizontal bars racing to their final values,
   a highlighted winner per question, and a full-screen "presentation mode" that steps through the
   questions one by one (for a TV or projector). Only visible once the admin sets `results_public`.
   Polling every few seconds is enough for live updates (no websockets).

### Data model (SQLite)
```
surveys    (id, slug, title, status[draft|open|closed], results_public)
questions  (id, survey_id, text, position)
options    (id, question_id, label, position)
responses  (id, survey_id, email, created_at, UNIQUE(survey_id, email))
answers    (response_id, question_id, option_id)
```
- `UNIQUE(survey_id, email)` enforces one vote per email.
- Totals come from a single `GROUP BY` query.
- Possible extra: a reusable "option list" (e.g. the people in the office) so the same names
  don't have to be typed for every question.

### Email without login (abuse concern)
Anyone can type a fake email and vote again. Options, from least to most effort:
1. Honor system: normalize emails (lowercase, trim), maybe limit votes per IP.
2. **Restrict to the company email domain** (recommended for an internal poll).
3. Magic-link verification (needs SES or the company SMTP), which adds real complexity.

### Admin auth
One or two admins, so no users table: store a bcrypt hash in an env variable and use a signed httpOnly session cookie.

### Stack suggestion
- React (Vite) + Recharts or Framer Motion for the animated bars.
- Express or Fastify + `better-sqlite3` (or FastAPI if Python is preferred).
- Backups: nightly cron `sqlite3 app.db ".backup /tmp/app.db"` then `aws s3 cp` to S3.

## Repo name
**`votebox`** (decided 2026-12-09, matches the existing repo).

## Decisions (answered 2026-12-09)
- **Scope:** a reusable tool for many surveys, each with its own slug. The admin creates, opens, closes and archives surveys.
- **Privacy:** the admin sees totals and percentages only, never who picked what.
  The admin *can* see **who has voted** (a list of emails, without their choices).
  - Caveat: to allow deleting one person's vote, `answers` stays linked to `responses` in the DB.
    "Anonymous" therefore means the app never exposes per-voter choices, not that the DB can't show them.
- **Anti-abuse:** an **email allowlist** provided by the admin, plus normalization (lowercase, trim). **No rate limit on voting** (see below).
  Only allowlisted emails can vote. If someone votes using a colleague's email, the admin
  **deletes that person's response** (answers are removed with it), so the real person can vote.
- **Re-voting:** no. A vote is final once submitted. A redo goes through the admin deleting the response.
- **Self-votes:** allowed. Options stay plain text, not linked to people.
- **Reveal:** both. A shareable results page (`/encuesta/:slug/resultados`) plus a full-screen presentation mode
  for a TV or projector, with polling for live updates.

### Schema changes implied by the decisions
```
voters     (id, email UNIQUE, name NULL, created_at)   -- global allowlist (company roster), reused across surveys
responses  (id, survey_id, email, created_at, UNIQUE(survey_id, email))
answers    (response_id REFERENCES responses ON DELETE CASCADE, question_id, option_id)
```
- Allowlist check: the normalized email must exist in `voters`. Bulk import by pasting or CSV upload in the admin.
- Admin "who voted" view: `SELECT email, created_at FROM responses WHERE survey_id = ?`, plus "not voted yet" = voters minus responses.
- Admin "delete vote": `DELETE FROM responses WHERE id = ?` (with `PRAGMA foreign_keys = ON`).
- Optional later: per-survey allowlists (a `survey_voters` join table) if some surveys target a subset of people.

## Stack (decided 2026-12-09)
**Next.js for both frontend and backend** (one app, no `/client` + `/server` split), replacing the
"React + Express/Fastify" suggestion above. Next 16.5 with Cache Components; server actions for
mutations, plus one route handler for the polled results JSON.
- SQLite through Node's built-in **`node:sqlite`** instead of `better-sqlite3`: no native build on Windows or Lightsail.
  Because it's synchronous, every read calls `await connection()` first so it runs per request, not at build time.
- Admin auth: scrypt hash (`node:crypto`) instead of bcrypt, so no dependency. Same idea: hash in env, signed httpOnly cookie.
- Only admin login is rate-limited (5 failed attempts per IP per 15 min). Voting is not limited: see "Decisions after review".
- Deploy: Nginx proxies *everything* to `next start` (not just `/api`). See the README.

## Decisions after review (2026-12-09)
These came up in a code review and were decided as intended behavior. Don't re-flag them as bugs.
- **A rejected vote clears the form.** React resets the form after the action, even on an error
  (not on the list, already voted). That's wanted.
- **No rate limit on voting.** The office shares one public IP, so a per-IP limit would add up everyone's
  mistakes and could block the whole room at an event. Someone guessing colleagues' emails to vote
  as them is acceptable: if it's reported, the admin resets that person's vote and they vote again.
- **The admin may see live totals**, even though, combined with the "who voted" list, they can reveal
  how a person voted. Voters are still never shown anyone's choices.

## Voting flow (decided 2026-12-09)
One card at a time, built for phones:
1. **Email card** with "Comenzar". The email is checked on the server right away (survey open, on the voter list,
   hasn't voted). Errors show on that card and the email stays filled in.
2. **One card per question**, with "2 de 5" and a progress bar. Tapping an option slides to the next question
   (CSS animation; reduced motion respected). "← Anterior" goes back to fix a mis-tap.
   Each question is a short heading plus an optional **description** (`questions.description`, plain text, line
   breaks kept, max 500 characters) shown under it in normal case. It also shows on the TV question slide (not
   the countdown or the wall), the results page and the admin survey page. Editable after votes (decided
   2026-12-10; migration 4).
3. Tapping an option on the **last question** submits everything (re-validated on the server) and shows
   **only "¡Gracias por tu participación!"**: no links and no results. Below it, the survey's optional
   **closing message** (`surveys.closing_message`, plain text, line breaks kept, max 500 characters), set in the
   editor and editable even after votes (decided 2026-12-10; migration 2).
- Voters never get a path to results. The closed-survey page says only "La votación está cerrada." Results are
  for the admin and for the public URL the admin enables and shares.
- Nothing is saved until the last tap; reloading mid-way starts over. Voting needs JavaScript.

## Language (decided 2026-12-09)
The whole UI is in **Spanish**: neutral Latin American, informal "tú", locale `es-419` ("45%", one/other plurals).
- All text lives in one typed dictionary, `src/i18n/es.ts`, used as `t.<section>.<key>`. Spanish only, no switcher;
  a future language would be another file of type `Messages`.
- URLs are Spanish: `/encuesta/:slug`, `/encuesta/:slug/resultados`, `/admin/acceso`, `/admin/encuestas/nueva`,
  `/admin/encuestas/:id`, `/admin/encuestas/:id/editar`, `/admin/votantes`. Every path comes from `src/lib/routes.ts`.
- Browser validation bubbles, the 404 and the error pages are Spanish too. DB values (statuses) stay English.
- Code, comments, docs, commit messages and script output stay in English. The seed data is in Spanish.

## Themes (decided 2026-12-09)
- Each survey has a theme (`surveys.theme`, default `medec`); two exist: **MEDEC** (white/navy/red, like the
  corporate welcome card) and **Match Point Sunset** (dusk gradient, gold, green/lime, like the year-end event poster).
- Themed: voting pages and public results. Admin, login, home, 404 always MEDEC (navy header with red stripe).
- Sunset background is pure CSS (no photo). Colors picked by eye from the two designs, all in `src/app/themes.css`;
  every text/background pair checked for WCAG contrast (>= 4.5:1, headings >= 3:1).
- Theme can change even after votes (visual only).
- MEDEC logo: isotype `public/isotipo.webp` (provided) + "medec" text wordmark, on every theme; white on dark
  backgrounds via a CSS filter.
- First schema migration: versioned with `PRAGMA user_version` (`src/lib/db.ts`), applied when the DB is opened.

## Status (2026-12-09)
Built and tested end to end against a production build: voting (allowlist, normalization, one vote,
errors), admin login, survey status, results public/private, who voted / not voted, reset vote
(answers deleted by cascade, person can re-vote), voter list import, live results page.
Survey editor (create/edit/delete): one save per edit; new surveys start as draft; once a survey has votes,
questions/options can't be added or removed (text edits and reordering still allowed). "Fill with people" uses
the voter list as options (this covers the reusable option list idea).
Per-survey themes (MEDEC, Match Point Sunset) on branch `feat/survey-themes`.
Admin survey page shows the full voting and results links (site address taken from the admin's browser, so
nothing to configure) with a "Copiar enlace" button each (2026-12-10).

## Presentation mode (decided 2026-12-10)
A big reveal on a TV at the event, after voting closes. Admin only: "Presentar en pantalla" on the admin survey
page opens `/admin/presentar/:id` (full screen, survey theme, no admin header).
- Presenter-controlled: → / space / PageDown / Enter (or a clicker, or clicking the right half) moves on,
  ← / PageUp goes back, F full screen, Home back to the start.
- Steps: intro (title, vote count) → per question: the question alone, then a countdown that reveals options from
  last place to first (bars + percent only; tied winners together), the winner last with 🏆 and confetti →
  winners wall (one card per question). A question's ranking freezes when its countdown starts.
  On the countdown the winner's name sits on its own line, centered and large above its bar (room for long
  names and the Sunset script's swashes); other names sit left of their bars and wrap instead of "…"
  (decided 2026-12-10).
- Phones: opening the presentation sets `surveys.presenting` (migration 3). While it's set, the public results
  link shows "Mira la pantalla" (even if results are private) and the results feed returns no numbers. Reaching
  the winners wall clears it **and makes results public**, so phones switch to the full results by themselves.
  The admin page shows "Terminar presentación" for a host who quits halfway.

## Deploy (decided 2026-12-10)
The server uses a releases layout (`/srv/votebox/releases/<timestamp>`, `current` link, `shared/.env.local`,
`data/`, `backups/`), not the single folder the README first described. Updates go through `scripts/deploy.sh`,
installed as `/usr/local/bin/votebox-deploy` and run as `ubuntu`: builds a new release while the old one runs,
backs up the database, switches and restarts, rolls back by itself if the app doesn't answer, keeps 3 releases.
`votebox-deploy --rollback` goes back one release. See the README.
