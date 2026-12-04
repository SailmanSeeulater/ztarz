#!/usr/bin/env bash
# Run on your machine: builds the private cards (gitignored), copies them to the VPS and restarts
# the app so it reads them. Uses the `oracle` SSH host; pass another as the first argument.
set -euo pipefail

host=${1:-oracle}
cd "$(dirname "$0")/.."

pnpm -s content
# Copied under a temporary name first, so the app never reads half a file.
scp -q src/generated/private-cards.json "$host:ztarz/deploy/private/private-cards.json.new"
ssh "$host" 'cd ~/ztarz/deploy/private && chmod 644 private-cards.json.new && mv private-cards.json.new private-cards.json && cd ~/ztarz && docker compose restart app'
echo "✓ private cards are live on $host"
