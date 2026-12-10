#!/bin/sh
# Run from any directory in a checkout with the portfolio dependencies installed.
set -eu
overlay=$(CDPATH='' cd -- "$(dirname -- "$0")" && pwd)
portfolio=$(CDPATH='' cd -- "$overlay/../.." && pwd)
preview=$(mktemp -d "${TMPDIR:-/tmp}/portfolio-gothic.XXXXXX")
cd "$portfolio"
rsync -a src public scripts content .content-collections *.json *.mjs *.ts pnpm-lock.yaml .gitignore "$preview/"
if [ "$(uname -s)" = Darwin ]; then
  /bin/cp -cR node_modules "$preview/node_modules"
else
  cp -a node_modules "$preview/node_modules"
fi
cd "$preview"
patch -p1 < "$overlay/typography.patch"
cp "$overlay/cyber-gothic.css" src/app/
mkdir -p public/fonts/unifrakturmaguntia
cp "$overlay"/fonts/* public/fonts/unifrakturmaguntia/
printf 'Preview copy: %s\n' "$preview"
exec npm run dev -- --hostname 127.0.0.1 --port "${PORT:-3101}"
