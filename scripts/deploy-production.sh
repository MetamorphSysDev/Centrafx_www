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

if curl -fsS -o /dev/null -w "www https %{http_code}\n" --max-time 10 --resolve tikker.trade:443:127.0.0.1 https://tikker.trade/ 2>/dev/null; then
  echo "WWW HTTPS health check passed."
else
  curl -fsS -o /dev/null -w "www http %{http_code}\n" --max-time 10 http://127.0.0.1/
  echo "WWW HTTP health check passed."
fi

echo "WWW deploy complete: $(git rev-parse --short HEAD)"
