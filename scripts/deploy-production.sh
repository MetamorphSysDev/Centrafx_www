#!/usr/bin/env bash
set -euo pipefail

APP_DIR="/opt/centrafx/www"

cd "$APP_DIR"

git fetch origin master
git checkout master
git reset --hard origin/master

npm ci
npm run build

test -f dist/index.html
curl -fsS -o /dev/null -w "www %{http_code}\n" --resolve tikker.trade:443:127.0.0.1 https://tikker.trade/
echo "WWW deploy complete: $(git rev-parse --short HEAD)"
