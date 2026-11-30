#!/usr/bin/env bash
# Runs on the VPS for every deploy, from the checkout, after `git pull` (so this is always
# the new commit's version of the script). CI calls it over SSH:
#
#   echo "$GHCR_TOKEN" | ssh vps "cd ~/ztarz && git pull --ff-only && deploy/remote-deploy.sh <sha> <ghcr-user>"
#
# The token arrives on stdin, is only used to log in, and expires when the CI job ends.
set -euo pipefail

tag=${1:?usage: remote-deploy.sh <sha> <ghcr-user>}
user=${2:?usage: remote-deploy.sh <sha> <ghcr-user>}
image=ghcr.io/sailmanseeulater/ztarz
cd "$(dirname "$0")/.."

stamp() { echo "== $1 $(date -u +%H:%M:%S)"; }

stamp "host"
df -h / | tail -1
free -h | head -2

stamp "login"
docker login ghcr.io -u "$user" --password-stdin
trap 'docker logout ghcr.io >/dev/null 2>&1 || true' EXIT

# The version that's live now, to tell whether this deploy brings new migrations.
prev=$(sed -n 's/^ZTARZ_TAG=//p' .env | tail -1)

# Pin the tag in .env, so a later hand-run `docker compose up -d` starts this version
# instead of falling back to :latest.
sed -i '/^ZTARZ_TAG=/d' .env
echo "ZTARZ_TAG=$tag" >> .env

stamp "pull $tag"
docker compose pull app

# Starting the migrator costs about a minute on this VM, so skip it when drizzle/ hasn't
# changed since the live version. Unknown or unreachable previous version: migrate anyway.
if [ -n "$prev" ] && git cat-file -e "$prev^{commit}" 2>/dev/null && git diff --quiet "$prev" "$tag" -- drizzle/; then
  stamp "migrate: no new migrations since ${prev:0:7}, skipped"
else
  stamp "migrate"
  docker compose run --rm migrate
fi

stamp "up"
docker compose up -d --no-deps app

stamp "check"
docker compose ps

# The right version, not just a running one.
have=$(docker inspect -f '{{.Config.Image}}' ztarz-app)
if [ "$have" != "$image:$tag" ]; then
  echo "ztarz-app is running $have, expected $image:$tag"
  exit 1
fi

# Answering, not just started: ask /api/health (which also queries the database) every
# second for up to two minutes, and stop early if the container dies.
ok=""
for _ in $(seq 1 120); do
  if curl -fs -m 3 http://127.0.0.1:3020/api/health >/dev/null; then ok=yes; break; fi
  [ "$(docker inspect -f '{{.State.Running}}' ztarz-app)" = "true" ] || break
  sleep 1
done
restarts=$(docker inspect -f '{{.RestartCount}}' ztarz-app)
if [ -z "$ok" ] || [ "$restarts" != "0" ]; then
  echo "ztarz-app is not healthy (restarts=$restarts):"
  docker compose logs --tail=80 app
  exit 1
fi

docker image prune -f >/dev/null
stamp "done: $image:$tag is live"
