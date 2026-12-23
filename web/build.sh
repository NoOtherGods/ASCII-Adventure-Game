#!/bin/sh
# Builds the installable web app into web/dist from the one-file game.
set -e
cd "$(dirname "$0")"
rm -rf dist && mkdir dist
cp manifest.webmanifest sw.js icon-180.png icon-512.png _headers dist/
python3 ../mockups/build.py dist/game.html
python3 - <<'PY'
import os
s=open('dist/game.html').read();os.remove('dist/game.html')
head='''<meta name="robots" content="noindex"><meta name="theme-color" content="#070508">
<link rel="manifest" href="manifest.webmanifest"><link rel="icon" href="icon-512.png"><link rel="apple-touch-icon" href="icon-180.png">
<meta name="mobile-web-app-capable" content="yes"><meta name="apple-mobile-web-app-capable" content="yes">
<meta name="apple-mobile-web-app-status-bar-style" content="black-translucent"><meta name="apple-mobile-web-app-title" content="Firelight">
<script>if('serviceWorker' in navigator)navigator.serviceWorker.register('sw.js')</script>
</head>'''
assert s.count('</head>')==1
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
