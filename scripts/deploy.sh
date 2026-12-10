#!/usr/bin/env bash
# Deploys votebox on the server: builds a new release next to the live one and switches to it only
# once the build has worked. The live site keeps running until the switch (a few seconds' restart).
#
# Server layout:
#   /srv/votebox/releases/<timestamp>/   one git checkout per deploy
#   /srv/votebox/current -> releases/…   what the systemd service runs
#   /srv/votebox/shared/.env.local       linked into every release
#   /srv/votebox/data/                   the SQLite database (outside the releases, so it survives them)
#   /srv/votebox/backups/                a database copy taken before each deploy
#
# Install (once, from a checkout of this repo on the server):
#   sudo install -m 755 scripts/deploy.sh /usr/local/bin/votebox-deploy
# Usage (as a sudo-capable user such as ubuntu; app files are written as the votebox user):
#   votebox-deploy              deploy the latest main
#   votebox-deploy <branch|tag> deploy another branch or tag
#   votebox-deploy --rollback   switch back to the previous release
set -euo pipefail

BASE="${VOTEBOX_BASE:-/srv/votebox}"
APP_USER="${VOTEBOX_USER:-votebox}"
SERVICE="${VOTEBOX_SERVICE:-votebox}"
PORT="${VOTEBOX_PORT:-3100}"
KEEP="${VOTEBOX_KEEP:-3}" # releases kept on disk, the live one included

log() { printf '\n==> %s\n' "$*"; }
die() { printf '\ndeploy: %s\n' "$*" >&2; exit 1; }
# Runs a command as the app user. A login shell, so the user's Node/npm and git setup apply.
# Arguments go through "$@", never into the command string, so nothing needs quoting.
app() { local script=$1; shift; sudo -u "$APP_USER" -H bash -lc "$script" votebox-deploy "$@"; }

# Releases are handled by name (their timestamp folder), oldest first. Names, not paths, are compared,
# so the same folder written two ways (through a symlink, say) can't look like two releases.
releases() { app 'ls -1 "$1/releases" | sort' "$BASE"; }
live() { basename "$(app 'readlink -f "$1/current"' "$BASE")"; }

switch_to() {
  # Atomic: a new link is renamed over the old one, so "current" always points somewhere.
  app 'ln -sfn "$1/releases/$2" "$1/current.new" && mv -Tf "$1/current.new" "$1/current"' "$BASE" "$1"
}

restart_and_check() {
  sudo systemctl restart "$SERVICE"
  for _ in $(seq 1 30); do
    if curl -fsS -o /dev/null "http://127.0.0.1:$PORT/"; then return 0; fi
    sleep 1
  done
  return 1
}

# One deploy at a time.
LOCK="$BASE/.deploy.lock"
app 'mkdir "$1"' "$LOCK" 2>/dev/null || die "another deploy is running (or one crashed: remove $LOCK)."
NEW="" # name of a release being built; deleted on exit unless it went live
cleanup() {
  if [[ -n "$NEW" ]]; then app 'rm -rf "$1"' "$BASE/releases/$NEW"; fi
  app 'rmdir "$1"' "$LOCK" || true
}
trap cleanup EXIT

PREV="$(live)"
app 'test -d "$1"' "$BASE/releases/$PREV" || die "$BASE/current doesn't point to a release."

if [[ "${1:-}" == "--rollback" ]]; then
  TARGET="$(releases | grep -Fx -B1 "$PREV" | head -n1)"
  [[ -n "$TARGET" && "$TARGET" != "$PREV" ]] || die "no older release to roll back to."
  log "Rolling back: $PREV -> $TARGET"
  switch_to "$TARGET"
  restart_and_check || die "the app didn't answer after the rollback; check: journalctl -u $SERVICE -n 50"
  log "Live: $TARGET"
  exit 0
fi

REF="${1:-main}"
ENV_FILE="$BASE/shared/.env.local"
app 'test -f "$1"' "$ENV_FILE" || die "$ENV_FILE is missing."
# The database must live outside the releases, or each deploy would start with an empty one.
DB_PATH="$(app 'sed -n "s/^DATABASE_PATH=//p" "$1" | tail -n1' "$ENV_FILE" | tr -d "\"'")"
[[ "$DB_PATH" == /* ]] || die "DATABASE_PATH in $ENV_FILE must be an absolute path (it is '${DB_PATH:-unset}')."

REPO="$(app 'git -C "$1" remote get-url origin' "$BASE/releases/$PREV")"
NEW="$(date +%Y%m%d-%H%M%S)"
DIR="$BASE/releases/$NEW"

log "Cloning $REF into $NEW"
app 'git clone --quiet --depth 1 --branch "$1" "$2" "$3"' "$REF" "$REPO" "$DIR"
app 'ln -s "$1" "$2/.env.local"' "$ENV_FILE" "$DIR"

log "Installing and building (the live site keeps running)"
app 'cd "$1" && npm ci --no-audit --no-fund && npm run build' "$DIR"

if app 'test -f "$1"' "$DB_PATH"; then
  BACKUP="$BASE/backups/pre-deploy-$NEW.db"
  log "Backing up the database to $BACKUP"
  # Online backup through Node's built-in SQLite (safe while the app is running; no sqlite3 CLI needed).
  app 'node -e "
    const { DatabaseSync, backup } = require(\"node:sqlite\");
    const db = new DatabaseSync(process.argv[1], { readOnly: true });
    backup(db, process.argv[2]).finally(() => db.close());
  " "$1" "$2"' "$DB_PATH" "$BACKUP"
fi

log "Switching to $NEW and restarting"
switch_to "$NEW"
if ! restart_and_check; then
  log "The new release didn't answer: rolling back to $PREV"
  switch_to "$PREV"
  restart_and_check || die "the old release didn't answer either; check: journalctl -u $SERVICE -n 50"
  # NEW is still set, so the failed release is deleted on exit.
  die "deploy failed; $PREV is live again. Logs: journalctl -u $SERVICE -n 50"
fi
LIVE="$NEW"
NEW="" # it's live: keep it

log "Removing old releases (keeping $KEEP)"
releases | head -n "-$KEEP" | while read -r old; do
  [[ "$old" == "$LIVE" || "$old" == "$PREV" ]] && continue
  echo "    $old"
  app 'rm -rf "$1"' "$BASE/releases/$old"
done

COMMIT="$(app 'git -C "$1" log -1 --format="%h %s"' "$DIR")"
log "Live: $LIVE ($COMMIT)"
