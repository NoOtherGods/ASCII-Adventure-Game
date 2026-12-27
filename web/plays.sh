#!/bin/sh
# What was played on dev and main (the "from" field says which; "player" is a random code per device, "name" is their nickname if they gave one). plays.sh = list the fights; plays.sh KEY = one fight in full. Needs CF_ACCOUNT.
B="https://api.cloudflare.com/client/v4/accounts/$CF_ACCOUNT/storage/kv/namespaces";A=${CF_TOKEN:+-H "Authorization: Bearer $CF_TOKEN"}
ID=$(curl -fsS $A "$B?per_page=100" | python3 -c "import json,sys;print(next(n['id'] for n in json.load(sys.stdin)['result'] if n['title']=='firelight-plays'))")
if [ -n "$1" ];then curl -fsS $A "$B/$ID/values/$(python3 -c "import sys,urllib.parse as u;print(u.quote(sys.argv[1],safe=''))" "$1")"
else curl -fsS $A "$B/$ID/keys?limit=1000" | python3 -c "import json,sys
for k in json.load(sys.stdin)['result']:print(k['name'],k.get('metadata'))";fi
