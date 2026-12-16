#!/bin/bash
set -eu
: "${PG_BIN:?diretório de binários do PostgreSQL}"
root=$(mktemp -d /tmp/cj-lab.XXXXXXXX)
"$PG_BIN/initdb" -D "$root/data" -A trust --no-locale -E UTF8 >"$root/init.log"
"$PG_BIN/pg_ctl" -D "$root/data" -l "$root/log" -o "-k $root -h '' -p 5432" -w start
trap '"$PG_BIN/pg_ctl" -D "$root/data" -m fast -w stop' EXIT
node "$(dirname "$0")/test.cjs" "$root"
