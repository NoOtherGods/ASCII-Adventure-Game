#!/bin/sh
# Builds the installable web app into web/dist from the one-file game. LAUNCH=demo builds the tech demo instead.
set -e
cd "$(dirname "$0")"
rm -rf dist && mkdir dist
cp manifest.webmanifest sw.js icon-180.png icon-512.png _headers dist/
if [ "$LAUNCH" = demo ]; then
  python3 ../mockups/build.py dist/game.html --demo
  sed -i 's/"name":"Firelight","short_name":"Firelight"/"name":"Firelight Demo","short_name":"Firelight Demo"/;s/"orientation":"landscape"/"orientation":"any"/' dist/manifest.webmanifest
else python3 ../mockups/build.py dist/game.html; fi
python3 - <<'PY'
import os
s=open('dist/game.html').read();os.remove('dist/game.html');demo=os.environ.get('LAUNCH')=='demo'
head='''<meta name="robots" content="noindex"><meta name="theme-color" content="#070508">
<link rel="manifest" href="manifest.webmanifest"><link rel="icon" href="icon-512.png"><link rel="apple-touch-icon" href="icon-180.png">
<meta name="mobile-web-app-capable" content="yes"><meta name="apple-mobile-web-app-capable" content="yes">
<meta name="apple-mobile-web-app-status-bar-style" content="black-translucent"><meta name="apple-mobile-web-app-title" content="Firelight">
<script>if('serviceWorker' in navigator)navigator.serviceWorker.register('sw.js')</script>
</head>'''
assert s.count('</head>')==1
if demo:head=head.replace('content="Firelight"','content="Firelight Demo"')
open('dist/index.html','w').write(s.replace('</head>',head))
PY
# One self-contained worker script that serves every file, for deploys that can't upload assets.
python3 - <<'PY'
import base64,json
T={'index.html':'text/html; charset=utf-8','manifest.webmanifest':'application/manifest+json','sw.js':'text/javascript','icon-180.png':'image/png','icon-512.png':'image/png'}
F={'/'+('' if k=='index.html' else k):[t,base64.b64encode(open('dist/'+k,'rb').read()).decode()] for k,t in T.items()}
open('dist/_worker.js','w').write('const F='+json.dumps(F)+''';
export default{fetch(q){const f=F[new URL(q.url).pathname];if(!f)return new Response('Not found',{status:404});return new Response(Uint8Array.from(atob(f[1]),c=>c.charCodeAt(0)),{headers:{'content-type':f[0],'cache-control':'no-cache','x-robots-tag':'noindex','x-content-type-options':'nosniff'}})}};
''')
PY
