#!/usr/bin/env bash
# Existing Cloudflare Pages upload, with exhaustive discovery and production readback.
set -euo pipefail
cd "$(dirname "$0")/../.."
mkdir -p site-release-report
python3 scripts/site-release/discover.py --output site-release-report/discovery.json
export SITE_DISCOVERY="$PWD/site-release-report/discovery.json"
bash tests/test_site_release.sh
# T-261130-005: a public repo missing from catalog.json blocks the release (add it, or ignore it with a reason).
if command -v gh >/dev/null 2>&1 && gh auth status >/dev/null 2>&1; then
  gh repo list ssamssae --visibility public --limit 200 --json name > site-release-report/public-repos.json
  node scripts/check-catalog-public-repos.mjs site-release-report/public-repos.json
else
  echo "warn: gh unavailable — public repo vs catalog check skipped" >&2
fi
npm run build
npm run build:protein
npm run verify:shared-header
npm run verify:i18n-coverage # T-261213-065: 영어로 볼 때 한글이 남으면 배포하지 않는다
npm run verify:shared-footer
npm run verify:dark-cards
npm run verify:palette-copies
npm run verify:tone-pairs
npx wrangler pages deploy dist --project-name=kangdaejong-com --branch=main
npx wrangler pages deploy dist-protein --project-name=protein-kangdaejong --branch=main
# Upload success is not completion. Nonzero readback keeps the release incomplete.
node scripts/site-release/live.mjs --output site-release-report/production
