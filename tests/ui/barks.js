const {page}=require('../lib.js');(async()=>{const vp={L:{width:852,height:393},P:{width:390,height:780}}[process.argv[2]];const{b,p,ev}=await page('am'+process.argv[2],vp,{real:1,touch:1});p.setDefaultTimeout(4000);const w=n=>p.waitForTimeout(n),ok=(n,v)=>console.log(v?'ok  ':'BAD ',n),sh=n=>p.screenshot({path:`am${process.argv[2]}${n}.png`}),tip=()=>p.evaluate(()=>document.querySelector('#tip').textContent),vis=s=>p.isVisible(s);
const c=await p.context().newCDPSession(p),T=(type,x,y)=>c.send('Input.dispatchTouchEvent',{type,touchPoints:type=='touchEnd'?[]:[{x,y}]}),tap=s=>p.tap(s);
await w(900);await ev("Title.on&&Title.close();shut();0");await w(400);await ev("beginRun({cls:'archer',mate:'mage',n:4,ri:5,seed:7,grp:['bandit','archer','shield'],lately:'{}'});0");await w(2600);await ev("intro=null;for(const u of mob){u.dozing=0;u.hp=u.max=30}0");await w(500);await ev("hero=lead=me;refresh();0");await w(300);
const map=await p.evaluate(()=>{const q=document.querySelector('#cv').getBoundingClientRect();return[q.left,q.top,q.width,q.height]}),cx=map[0]+map[2]/2,cy=map[1]+map[3]*.45;
if(process.argv[3]!='2'){
// look away, then aim: view stays
await T('touchStart',cx,cy);for(let i=1;i<=8;i++)await T('touchMove',cx-i*18,cy);await T('touchEnd');await w(300);const p0=await ev('pan&&pan.slice()');await tap('#c0');await w(700);const p1=await ev('pan&&pan.slice()');ok('view stays when aiming '+p0+' '+p1,p0&&p1&&Math.hypot(p0[0]-p1[0],p0[1]-p1[1])<1);ok('zoomed out '+await ev('zoom.toFixed(2)'),await ev('zoom<-.15'));ok('cancel shown',await vis('#cxl'));await sh(1);
await tap('#cxl');await w(200);ok('cancel works',await ev('!kickO&&hero.ap==2&&hero.shafts==3'));ok('cancel hides',!await vis('#cxl'));
// aim to the edge: the view slides, the angle holds
await tap('#bk');await w(500);await tap('#c0');await w(500);const ex=map[0]+14,ey=cy+20;await T('touchStart',cx-40,cy);await T('touchMove',ex+60,ey);await T('touchMove',ex,ey);await w(300);const a0=await ev('kickA'),v0=await ev('cam.slice()');await w(700);const a1=await ev('kickA'),v1=await ev('cam.slice()');ok('slides '+v0.map(q=>q|0)+' > '+v1.map(q=>q|0),v1[0]>v0[0]+15);ok('angle holds '+a0+' '+a1,Math.abs(a0-a1)<.05);await sh(2);
// let go on the cancel button
const q=await p.evaluate(()=>{const r=document.querySelector('#cxl').getBoundingClientRect();return[r.left+r.width/2,r.top+r.height/2]});await T('touchMove',...q);await T('touchEnd');await w(200);ok('let go on Cancel: '+await tip(),await ev('!kickO&&!lock&&hero.ap==2'));
// shoot far with the view kept
await tap('#c0');await w(200);await T('touchStart',cx-30,cy);await T('touchMove',cx-90,cy+10);await T('touchEnd');await w(300);for(let i=0;i<30&&await ev('lock');i++)await w(300);await w(200);ok('shot fired',await ev('me.shafts==2'));ok('view free after',await ev('!pan'));
}else{
// spent, free steps left
await ev("hero.ap=0;hero.left=2;refresh();0");await w(300);ok('switch button: '+await p.textContent('#cxl'),await vis('#cxl'));await sh(3);await tap('#cxl');await w(300);ok('switched',await ev("hero.cls=='mage'"));
// gust
await ev("rooms.forEach(r=>0);hero.mana=10;0");const g=await ev("[2,3,4,6,7,8].find(i=>driftSlot(i)==GUST)??-1");if(g<0)console.log('no gust here');else{const s='#c'+g,m=await ev('hero.mana');await tap(s);await w(200);ok('gust armed',await ev("kickO&&kickO.k=='Gust'"));await tap(s);await w(200);ok('gust again cancels',await ev('!kickO'));await tap(s);await w(200);await tap('#cxl');await w(200);ok('gust cancel',await ev(`!kickO&&hero.ap==2&&hero.mana==${m}`));await tap(s);await w(100);await tap('#c0');await w(200);ok('gust to fire swaps',await ev('!kickO&&spell==0'));ok('cancel for spells',await vis('#cxl'));await tap('#cxl');await w(100);ok('spell off',await ev('spell<0'))}
// nobody fades to grey
await ev("(()=>{const q=document.querySelector('#c0').getBoundingClientRect(),m=cv.getBoundingClientRect(),k=cv.width/m.width/scale;mob[0].x=(q.left+20-m.left)*k+cam[0];mob[0].y=(q.bottom+6-m.top)*k+cam[1]})()");await w(300);ok('opacity full',await p.evaluate(()=>[...document.querySelector('#fight').children].every(g=>getComputedStyle(g).opacity=='1')));await sh(4);
// recall through a tall body, visibly
console.log('recall',await ev("(()=>{const h=me,m=mob.find(f=>!f.weak);mob=[m];m.x=h.x+40;const o=[];for(const d of[-14,-8,0,8,14,20,28]){m.y=h.y+d;o.push(d+':'+recallHits(h,{x:h.x+80,y:h.y,u:null}).length)}return o+''})()"));}await b.close()})()
