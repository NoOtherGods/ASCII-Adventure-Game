const {page}=require('../lib.js');(async()=>{const P=process.argv[2]=='P',vp=P?{width:390,height:780}:{width:852,height:393},{b,p,ev}=await page('pull'+process.argv[2],vp,{real:1,touch:1});p.setDefaultTimeout(4000);const w=n=>p.waitForTimeout(n),ok=(n,v)=>console.log(v?'ok  ':'BAD ',n),sh=n=>p.screenshot({path:`pl_${process.argv[2]}${n}.png`}),tip=()=>p.evaluate(()=>document.querySelector('#tip').textContent);const c=await p.context().newCDPSession(p),T=(type,x,y)=>c.send('Input.dispatchTouchEvent',{type,touchPoints:type=='touchEnd'?[]:[{x,y}]});
await w(900);await ev("Title.on&&Title.close();shut();beginRun({cls:'archer',mate:'mage',n:1});endFight();load(0);run.ri=0;run.seed=0;run.grp=['bandit','archer'];mix=true;dealFight(true);0");await w(1500);await ev("intro=null;wxKind='calm';hero=lead=me;for(const u of mob){u.dozing=0;u.hp=u.max=30}refresh();0");await w(400);
const cx=vp.width/2,cy=P?330:200;let A;
for(const[i,n,sp]of[[0,'Shoot',1],[4,'Pin',1],[5,'Watch',1]]){await ev("hero=lead=me;me.ap=2;me.shafts=3;me.aimed=0;watching=null;refresh();0");await w(200);await p.evaluate(i=>document.querySelector('#c'+i).click(),i);await w(500);ok(n+' armed: '+await tip(),await ev('!!kickO'));
 // a plain tap keeps it armed and spends nothing
 await T('touchStart',cx,cy);await T('touchEnd');await w(150);ok(n+' tap does nothing',await ev('!!kickO&&me.ap==2&&me.shafts==3'));
 // pull down-left: aims up-right
 await T('touchStart',cx,cy);await T('touchMove',cx-30,cy+20);await T('touchMove',cx-75,cy+50);await w(350);A=await ev('kickA');ok(n+' aims the other way '+(+A).toFixed(2),Math.abs(A-Math.atan2(-50,75))<.02);if(n=='Shoot')await sh(0);
 // back to where it started: no shot
 await T('touchMove',cx-3,cy+2);await T('touchEnd');await w(150);ok(n+' let go at rest, nothing spent',await ev('!!kickO&&me.ap==2&&me.shafts==3'));
 // cancel button
 await T('touchStart',cx,cy);await T('touchMove',cx-60,cy+10);const q=await p.evaluate(()=>{const r=document.querySelector('#cxl').getBoundingClientRect();return[r.left+r.width/2,r.top+r.height/2]});await T('touchMove',...q);await T('touchEnd');await w(150);ok(n+' cancel',await ev('!kickO&&me.ap==2'));
 await p.evaluate(i=>document.querySelector('#c'+i).click(),i);await w(300);const y0=await ev('[me.x,me.y]');await T('touchStart',cx,cy);await T('touchMove',cx-90,cy);await w(100);await T('touchEnd');for(let k=0;k<20&&await ev('lock');k++)await w(250);await w(200);ok(n+' fired: '+await tip(),await ev('me.shafts==2&&!kickO'))}
await b.close()})()
