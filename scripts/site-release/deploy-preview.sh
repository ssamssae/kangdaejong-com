#!/usr/bin/env bash
# T-261208-062 U4: 미리보기 전용 올리기 — 운영(main)과 따로 Cloudflare Pages 가지 배포(--branch, 기본 redesign).
#   운영 배포(deploy.sh)는 --branch=main 고정이라 여기서 부르지 않는다. 이 스크립트는 main 으로 올리지 않는다.
#   빌드는 SITE_PREVIEW 로 공용 머리말(mb-components.js)을 같은 사이트 경로로 읽고, 미리보기 주소가 검색에 잡히지 않게
#   dist/_headers 끝에 X-Robots-Tag: noindex 를 붙인다(운영 빌드 dist 에는 없다).
# 쓰는 법: npm run deploy:preview [-- <가지 이름>]   → https://<가지>.kangdaejong-com.pages.dev/
set -euo pipefail
cd "$(dirname "$0")/../.."
BRANCH="${1:-redesign}"
if [[ ! "$BRANCH" =~ ^[a-z0-9][a-z0-9-]{0,27}$ ]] || [[ "$BRANCH" == main ]]; then
  echo "deploy-preview: branch must be a lowercase preview name other than main (got: $BRANCH)" >&2
  exit 2
fi
bash tests/test_site_release.sh
SITE_PREVIEW="$BRANCH" npm run build
printf '\n# T-261208-062 U4: preview build only — keep preview hosts out of search.\n/*\n  X-Robots-Tag: noindex\n' >> dist/_headers
npx wrangler pages deploy dist --project-name=kangdaejong-com --branch="$BRANCH" --commit-dirty=true
URL="https://${BRANCH}.kangdaejong-com.pages.dev/"
# Readback (logged out): the preview alias must answer 200 with noindex.
for path in "" products/ now/; do
  code=$(curl -s -o /dev/null -w '%{http_code}' "${URL}${path}")
  robots=$(curl -sI "${URL}${path}" | tr -d '\r' | awk -F': ' 'tolower($1)=="x-robots-tag"{print $2}')
  echo "preview ${URL}${path} -> ${code} x-robots-tag=${robots:-none}"
  [[ "$code" == 200 ]] || { echo "deploy-preview: ${URL}${path} is not 200" >&2; exit 1; }
done
echo "Preview: ${URL}"
