#!/bin/sh
# Builds the installable web app into web/dist from src/. LAUNCH=demo builds the tech demo instead.
set -e
cd "$(dirname "$0")"
rm -rf dist && mkdir dist
cp manifest.webmanifest sw.js icon-180.png icon-512.png _headers dist/
if [ "$LAUNCH" = demo ]; then
  node ../tools/build.js dist/game.html --demo
  node ../tools/build.js dist/mine.html --deep
  sed -i 's/"name":"Firelight","short_name":"Firelight"/"name":"Firelight Demo","short_name":"Firelight Demo"/;s/"orientation":"landscape"/"orientation":"any"/' dist/manifest.webmanifest
else node ../tools/build.js dist/game.html; fi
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
if demo:m=open('dist/mine.html').read();open('dist/mine.html','w').write(m.replace('</head>',head))
PY
# One self-contained worker script that serves every file, for deploys that can't upload assets.
python3 - <<'PY'
import base64,json,os
T={'index.html':'text/html; charset=utf-8','manifest.webmanifest':'application/manifest+json','sw.js':'text/javascript','icon-180.png':'image/png','icon-512.png':'image/png'}
if os.environ.get('LAUNCH')=='demo':T['mine.html']='text/html; charset=utf-8'
F={'/'+('' if k=='index.html' else 'mine' if k=='mine.html' else k):[t,base64.b64encode(open('dist/'+k,'rb').read()).decode()] for k,t in T.items()}
open('dist/_worker.js','w').write('const F='+json.dumps(F)+''';
// Fights are posted here and kept in the PLAYS store. Nothing here can read them back.
const save=async(q,e)=>{const u=new URL(q.url);if(!e.PLAYS||!/^((night|next)\\.)?firelight-rooms\\.pages\\.dev$/.test(u.hostname))return new Response('Not here',{status:404});if(q.headers.get('origin')!=u.origin)return new Response('No',{status:403});const t=await q.text();if(t.length>90000)return new Response('Too big',{status:413});let d;try{d=JSON.parse(t)}catch{return new Response('Bad',{status:413})}if(!d||d.v!==1||!Array.isArray(d.log))return new Response('Bad',{status:413});await e.PLAYS.put('play:'+new Date().toISOString()+':'+Math.random().toString(36).slice(2,8),JSON.stringify(d),{metadata:{from:String(d.from).slice(0,6),player:String(d.player).slice(0,8),name:String(d.name||'').slice(0,20),kind:String(d.kind).slice(0,12),n:+d.n||0,who:String(d.who).slice(0,40),room:String(d.room).slice(0,30),result:String(d.result).slice(0,8),secs:+d.secs||0}});return new Response('ok')};
export default{fetch(q,e){if(q.method=='POST'&&new URL(q.url).pathname=='/play')return save(q,e);const f=F[new URL(q.url).pathname];if(!f)return new Response('Not found',{status:404});return new Response(Uint8Array.from(atob(f[1]),c=>c.charCodeAt(0)),{headers:{'content-type':f[0],'cache-control':'no-cache','x-robots-tag':'noindex','x-content-type-options':'nosniff'}})}};
''')
PY
