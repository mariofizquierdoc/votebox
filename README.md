# votebox

Fun internal multiple-choice polls ("¿Quién toma más café?"). **The UI is in Spanish** (neutral Latin American, informal "tú"). Voters enter their work
email (checked against an allowlist) and vote once. Admins see totals and who has voted, never who
picked what, and can reveal live results on a shareable page.

**Stack:** Next.js 16 (App Router, Cache Components) · React 19 · Tailwind 4 · SQLite through Node's
built-in `node:sqlite` (no native modules to compile). Requires **Node 24 or later**. The scripts in
`scripts/` also rely on Node running TypeScript directly.

## Local development

```bash
npm install
npm run -s hash-password -- "choose-a-password" > .env.local   # writes ADMIN_PASSWORD_HASH + SESSION_SECRET
npm run db:seed        # example survey "premios-oficina" + voters mark/allan/ana@example.com
npm run dev
```

- Vote: http://localhost:3000/encuesta/premios-oficina
- Admin: http://localhost:3000/admin
- Results: http://localhost:3000/encuesta/premios-oficina/resultados (only once the admin makes them public; admins can preview)

The database file is `data/votebox.db` (override with `DATABASE_PATH`). The schema is created on startup (`src/lib/db.ts`).

## Layout

| Path | What |
|---|---|
| `src/lib/db.ts` | Connection, schema, versioned migrations (`PRAGMA user_version`, applied on open), transaction helper, email normalization |
| `src/lib/data.ts` | All queries: surveys, voting, results (counts only), voter status, allowlist |
| `src/lib/survey-editor.ts` | Create/edit/delete surveys; structure locked once a survey has votes |
| `src/lib/auth.ts` | Single admin password (scrypt hash in env) + HMAC-signed httpOnly cookie |
| `src/lib/rate-limit.ts` | In-memory limit on failed admin logins per IP (voting is deliberately not limited) |
| `src/lib/routes.ts` | Every URL in one place (paths are in Spanish) |
| `src/themes/index.ts` | Theme registry: ids, names, picker swatches, which logo (color/white) |
| `src/app/themes.css` | Each theme's colors and fonts as CSS variables under `[data-theme="…"]`, plus the card frame and background |
| `src/app/encuesta/theme-frame.tsx` | Applies a survey's theme to the voting/results pages; MEDEC logo (isotype + wordmark, color or white) |
| `src/i18n/` | `es.ts`: all user-facing text; `index.ts`: `t`, locale `es-419`, number/percent formatting; `validation.ts`: Spanish browser-validation messages |
| `src/app/encuesta/[slug]` | Voter page: email card, then one card per question (auto-advance with a slide), then "¡Gracias por tu participación!". Server actions to check the email and submit the vote |
| `src/app/encuesta/[slug]/resultados` | Public results, polling every 4 s |
| `src/app/api/encuestas/[slug]/resultados` | JSON totals for polling |
| `src/app/admin` | `acceso` (login), surveys list, `encuestas/nueva`, `encuestas/[id]` (status, results, who voted, reset vote), `encuestas/[id]/editar`, `votantes` (voter list) |
| `src/app/not-found.tsx`, `error.tsx`, `global-error.tsx` | Spanish 404 and error pages |
| `scripts/` | `seed.ts`, `hash-password.ts` (run directly with Node's type stripping) |

## Themes

Each survey has a theme, picked in the editor (can be changed at any time, even after votes). It styles the
voting pages (email card, questions, thank-you, closed screen) and the public results page. The admin, login,
home and 404 pages always use MEDEC (the `data-theme` on `<html>`).

- **MEDEC** (default): white, navy, red; Montserrat, bold italic uppercase headings.
- **Sunset Match Point**: dusk gradient, gold, Match Point green/lime; Cinzel headings, Great Vibes script.

Components never name a theme: they use token utilities (`bg-vb-surface`, `text-vb-muted`, `bg-vb-primary`,
`vb-heading`, ...) mapped in `globals.css`, whose values come from `themes.css`.

**Add a theme:** one entry in `src/themes/index.ts` and one `[data-theme="<id>"]` block in `src/app/themes.css`
(copy an existing one; every variable must be defined). No database change: the id is validated in code.

**Logo:** the shield isotype is `public/isotipo.webp` (navy/red) followed by a "medec" text wordmark. On dark
backgrounds (Sunset, the admin header) the same image is turned white with a CSS filter (`.vb-logo-white` in
`themes.css`), so there is no second file to maintain.

## Deploy (AWS Lightsail, next to Sala Libre)

Nginx proxies everything to `next start`. There's no separate static build, because Next serves its own assets.

The app needs **Node 24 or later** on the instance. Check with `node -v`. If the instance has an older
Node, there are two options:

- **Upgrade the system Node to 24 (NodeSource).** This replaces Node for *every* app on the instance,
  including Sala Libre, so first check that Sala Libre runs on Node 24.
- **Install Node 24 for this app only** with a version manager such as `nvm` or `fnm`, and point
  `ExecStart` below at that Node's `npm` (for example `/home/votebox/.nvm/versions/node/v24.x.x/bin/npm`).

```bash
# Option 1, once, as root (Ubuntu/Debian): replaces the system-wide Node
curl -fsSL https://deb.nodesource.com/setup_24.x | bash - && apt-get install -y nodejs

# on the instance, as the app user
node -v   # must print v24.x or later
git clone <repo> /srv/votebox && cd /srv/votebox
npm ci && npm run build
npm run -s hash-password -- "<admin password>" > .env.local
echo "DATABASE_PATH=/srv/votebox/data/votebox.db" >> .env.local
```

`/etc/systemd/system/votebox.service`:

```ini
[Unit]
Description=votebox
After=network.target

[Service]
User=votebox
WorkingDirectory=/srv/votebox
Environment=NODE_ENV=production PORT=3100 HOSTNAME=127.0.0.1
ExecStart=/usr/bin/npm start
Restart=always

[Install]
WantedBy=multi-user.target
```

Nginx server block (TLS through certbot as usual):

```nginx
server {
    server_name votebox.example.com;

    location / {
        proxy_pass http://127.0.0.1:3100;
        proxy_http_version 1.1;
        proxy_set_header Host $host;                 # Server Actions compare Origin against Host
        proxy_set_header X-Forwarded-Host $host;
        proxy_set_header X-Forwarded-Proto $scheme;
        proxy_set_header X-Real-IP $remote_addr;     # used by the admin login limiter
        proxy_set_header X-Forwarded-For $proxy_add_x_forwarded_for;
        proxy_buffering off;                         # Next streams Suspense content
    }
}
```

Run **one** `next start` process: the login limiter is in memory, and SQLite expects a single writer.

### Backups

Nightly cron, using the SQLite online backup (safe while the app is running):

```cron
15 3 * * * sqlite3 /srv/votebox/data/votebox.db ".backup /tmp/votebox.db" && aws s3 cp /tmp/votebox.db s3://<bucket>/votebox/$(date +\%F).db
```

## Not built yet

- Full-screen presentation mode for the results (one question at a time, for a TV or projector).
