// The nickname: asked once before the first game, sent along with fights, changed in Options. Never on the demo or with saving turned off
const {chromium}=require('playwright'),{open}=require('../lib.js'),fs=require('fs'),G=__dirname+'/../out/'+(process.env.GAME||'game.html');
(async()=>{const b=await chromium.launch({args:['--use-angle=swiftshader','--enable-unsafe-swiftshader']}),s=open(fs.readFileSync(G,'utf8')),ok=(n,v)=>console.log((v?'ok   ':'BAD  ')+n);
const go=async(h,o,shot)=>{const c=await b.newContext(o),p=await c.newPage(),sent=[];p.setDefaultTimeout(20000);p.on('pageerror',e=>console.log('ERR',e.message));
await p.route('**/*',r=>{const u=new URL(r.request().url());if(u.pathname=='/play'){sent.push(JSON.parse(r.request().postData()));return r.fulfill({status:200,body:'ok'})}return u.pathname=='/'?r.fulfill({contentType:'text/html',body:s}):r.fulfill({status:404,body:''})});
await p.goto('https://'+h+'/');await p.waitForTimeout(1500);return{c,p,sent,shown:()=>p.evaluate(()=>!document.getElementById('nick').hidden),ev:t=>p.evaluate(t=>EV(t),t),shot}};
for(const[n,vp]of[['L',{width:852,height:393}],['P',{width:390,height:780}]]){
 const q=await go('firelight-rooms.pages.dev',{viewport:vp,hasTouch:true,isMobile:true}),{p,ev}=q;
 ok(n+' not asked before playing',!await q.shown());await p.tap('#tnew');await p.waitForTimeout(300);ok(n+' asked on New Game',await q.shown());await p.screenshot({path:'nick_'+n+'.png'});
 ok(n+' fits the screen',await p.evaluate(()=>{const r=document.querySelector('#nick>div').getBoundingClientRect();return r.left>=0&&r.top>=0&&r.right<=innerWidth&&r.bottom<=innerHeight}));
 await p.fill('#nickin','');await p.type('#nickin','  Big   <b>Q&xe ');await p.tap('#nickok');await p.waitForTimeout(300);
 ok(n+' closes and the game goes on',!await q.shown()&&await ev('!Title.on||document.getElementById("tm").hidden'));
 await p.waitForTimeout(2500);await ev("Title.close();shut();beginRun({cls:'warrior',mate:'archer',n:1});0");await p.waitForTimeout(600);await ev('endFight();0');await p.waitForTimeout(1500);
 const names=q.sent.map(d=>d.name);ok(n+' the fight carries the name ('+names+')',names.length>0&&names.every(x=>x=='Big bQxe'));
 await p.reload();await p.waitForTimeout(1500);await p.tap('#tnew');await p.waitForTimeout(400);ok(n+' only asked once',!await q.shown());
 await ev('Title.open();0');await p.waitForTimeout(300);await p.tap('#tset');ok(n+' in Options',/Big bQxe/.test(await p.textContent('#topt')));await p.tap('[data-o=nick]');await p.tap('#nickno');await p.waitForTimeout(200);ok(n+' can be removed',/Your nickname\s*None/.test(await p.textContent('#topt')));
 await p.context().close()}
{const q=await go('night.firelight-rooms.pages.dev',{viewport:{width:1100,height:680}});await q.p.click('#tnew');await q.p.waitForTimeout(300);await q.p.keyboard.type('qe 1x');ok('typing goes in the box',await q.p.inputValue('#nickin')=='qe 1x');await q.p.keyboard.press('Enter');await q.p.waitForTimeout(300);ok('Enter is OK',!await q.shown()&&await q.ev("read1('nick')")=='qe 1x');await q.c.close()}
{const q=await go('demo.firelight-rooms.pages.dev',{viewport:{width:852,height:393}});await q.p.click('#tnew');await q.p.waitForTimeout(300);ok('the demo never asks',!await q.shown());await q.c.close()}
{const q=await go('firelight-rooms.pages.dev',{viewport:{width:852,height:393}});await q.ev('Track.flip();0');await q.p.click('#tnew');await q.p.waitForTimeout(300);ok('saving off, never asks',!await q.shown());await q.c.close()}
await b.close()})()
