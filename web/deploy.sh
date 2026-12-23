#!/bin/sh
# Builds and puts the web app on Cloudflare Pages. LAUNCH=night (the default on this branch) goes to night.firelight-rooms.pages.dev;
# LAUNCH=demo puts the tech demo on demo.firelight-rooms.pages.dev;
# LAUNCH=main replaces the real live game, so only do that when the user says so.
# Needs CF_ACCOUNT, and CF_TOKEN unless a proxy signs requests.
set -e
cd "$(dirname "$0")"
sh build.sh
python3 - <<'PY'
b='----fl';s=open('dist/_worker.js').read()
open('dist/worker.bundle','w',newline='').write(f'--{b}\r\nContent-Disposition: form-data; name="metadata"\r\n\r\n{{"main_module":"_worker.js","compatibility_date":"2026-12-01"}}\r\n--{b}\r\nContent-Disposition: form-data; name="_worker.js"; filename="_worker.js"\r\nContent-Type: application/javascript+module\r\n\r\n{s}\r\n--{b}--\r\n')
PY
curl -fsS -X POST "https://api.cloudflare.com/client/v4/accounts/$CF_ACCOUNT/pages/projects/firelight-rooms/deployments" ${CF_TOKEN:+-H "Authorization: Bearer $CF_TOKEN"} \
  --form-string 'manifest={}' --form-string "branch=${LAUNCH:-night}" -F "_worker.bundle=@dist/worker.bundle;type=multipart/form-data; boundary=$(printf -- '----fl')" | python3 -c "import json,sys;d=json.load(sys.stdin);print('deployed' if d['success'] else d['errors'])"
