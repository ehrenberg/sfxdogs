#!/usr/bin/env sh
set -eu

cd "$(dirname "$0")/.."

compose="docker compose --profile fullstack"

cleanup() {
  $compose rm --stop --force api-e2e mailsink >/dev/null 2>&1 || true
}

trap cleanup EXIT
cleanup
$compose up --detach --force-recreate api-e2e mailsink
$compose run --rm -T e2e-full "$@"
