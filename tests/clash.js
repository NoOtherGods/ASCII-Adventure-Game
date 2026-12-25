// The clash hunt. Bots play every pair of characters, on purpose badly, and a referee looks for things that can't be true.
// node tests/clash.js [seconds, default 50] [wild|smart]      every pair, 4 at once. Notes go to tests/out/clash-<mode>.json
// node tests/clash.js show rook,archer 1234 wild              play one fight again and tell the whole story
// wild: any move at all, and people take a lot of killing, so strange things pile up. smart: plays to win, for the numbers.
const fs=require('fs'),path=require('path'),{spawn}=require('child_process');
const GAME=`(async([pairs,T0,mode,one])=>{
gl.texImage2D=()=>{};window.requestAnimationFrame=()=>0;await new Promise(r=>setTimeout(r,300));
const errs=[];addEventListener('unhandledrejection',e=>errs.push(String(e.reason&&e.reason.stack||e.reason).slice(0,300)));console.error=(...a)=>errs.push(a.map(q=>String(q&&q.stack||q)).join(' ').slice(0,300));
const wild=mode=='wild',D={fights:0,acts:0,turns:0,bad:{},mv:{},pair:{},room:{},foe:{},with:{},n:{}},T=performance.now(),story=[];
const nm=u=>u.bad?u.kind:u.cls||u.kind,go1=async()=>{for(let i=0;i<1600;i++){hold=0;fightStep(1/20);fx(1/20);parts=[];art=[];for(let k=0;k<12;k++)await 0;if(!lock)return true;if(errs.length&&i>200)return false}return false};
const st=u=>['hang','stun','frozen','blind','burning','wet','booze','slow','pin','hidden','guard','ward','chair','mag','dozing','down'].filter(k=>u[k]).concat(links.some(l=>l.hold&&l.a==u)?['held']:[],links.some(l=>!l.hold&&(l.a==u||l.b==u))?['chained']:[],fuses.some(z=>z.u==u)?['bomb']:[]);
const line=()=>[...team,...bones,...mob].filter(u=>u.hp>0||u.down).map(u=>nm(u)+'@'+u.tx+','+u.ty+' '+u.hp+(st(u).length?'('+st(u).join(' ')+')':'')).join('  ');
// What can't be true once everybody's standing still
const look1=after=>{const o=[],L=[...team,...bones,...mob].filter(u=>u.hp>0),say1=(k,u)=>o.push([k,u?nm(u):'']);
for(const u of L){
 if(![u.hp,u.max,u.tx,u.ty,u.x,u.y].every(Number.isFinite)||(u.ap!=null&&!Number.isFinite(u.ap)))say1('a number went bad',u);
 else{if(u.hp%1)say1('part of a heart',u);if(u.hp>u.max)say1('more health than they can have',u);if(u.ap<0)say1('less than no actions',u);
 if(u.x<0||u.tx<0){say1('alive but gone from the room',u);continue}
 if(!u.hang){if(Math.hypot(u.x-tc(u.tx),u.y-tf(u.ty))>2.5)say1('drawn away from where they stand',u);if(vt(u.tx,u.ty))say1('standing on thin air',u);else if(!open(u.tx,u.ty))say1('standing inside something solid',u);
 const v=L.find(v=>v!=u&&!v.hang&&at(v,u.tx,u.ty));if(v&&L.indexOf(v)>L.indexOf(u))say1('two in one spot with '+nm(v),u);if(u.drop)say1('floating',u)}}
 for(const k of['thrown','flying','fly','sent','sent0','soft','lit'])if(u[k])say1('still marked as '+k,u);if(u.act&&after!='')say1('still marked as moving',u);
 if(u.pin&&!nailed(u))say1('nailed to nothing',u);
 if(u.frozen&&u.burning)say1('frozen and burning',u);if(u.hang&&(u.chair||u.hidden))say1('hanging and '+(u.chair?'a chair':'hidden'),u);if(u.pin&&u.hang)say1('nailed and hanging',u);
 if(u.bad&&u.plan&&u.plan.tg&&u.plan.tg.hp<=0&&!u.stun&&!u.frozen&&!u.blind)say1('planning to hit somebody dead',u)}
for(const l of links){if(!(l.a.hp>0)||!(l.b.hp>0))say1('chained to the dead',l.a.hp>0?l.a:l.b.post?l.a:l.b);else if(l.hold){if(l.a.hang)say1('Rook holds somebody hanging',l.a);else if(gap(l.a,l.b.tx,l.b.ty)>1&&held()==l.a)say1('Rook holds from across the room',l.a);if(l.a.plan&&l.a.plan.tg==l.b&&l.a.plan.k!='held'&&l.a.kind!='boss'&&l.a.kind!='runt')say1('held, and going for Rook anyway',l.a)}else if(!l.a.hang&&!l.b.hang&&gap(l.a,l.b.tx,l.b.ty)>l.len+1)say1('chain stretched too far',l.a)}
if(links.filter(l=>l.hold).length>1)say1('Rook holds two at once');if(new Set(mob).size!=mob.length)say1('counted twice');
if(dragging)say1('a chain still thinks it is pulling');if(chainFx)say1('a chain still drawn');
for(const z of fuses)if(z.u&&!(z.u.hp>0))say1('a bomb on the dead',z.u);
for(const d of doors){if(vt(d.tx,d.ty))say1('a door over a drop')}
if(!foes().length&&!over)say1('nobody left, and the fight goes on');if(!pals().length&&!over&&!team.some(u=>u.down))say1('everybody lost, and the fight goes on');
const t=$('tip').textContent+' '+$('hud').textContent+' '+$('fight').textContent;const w=t.match(/.{0,30}(undefined|NaN|\\[object|null).{0,20}/);if(w)say1('broken words: '+w[0].trim());
return o};
const pick=l=>l[(Math.random()*l.length)|0];
// Moves the bot would never think of
const extra=h=>{const F=foes(),A=()=>Math.random()*6.283,o=[],add=(k,f)=>o.push([1,f,k]),m=team.find(u=>u!=h&&u.hp>0);if(h.hang||!F.length)return o;const f=pick(F);
if(reachMe&&reachMe.size>1){const k=pick([...reachMe.keys()]);if(k!=h.ty*TW+h.tx)add('walk',()=>tapFight(tc(k%TW),tf((k/TW)|0),null))}
if(h.cls=='archer'&&h.shafts>0){const a=A();add('pin',()=>pin(a));add('shoot',()=>shoot(a));add('watch',()=>watch(a))}
if(h.cls=='warrior'){const a=A();add('payback',()=>payback(a));if(!h.ran)add('charge',()=>charge(a));if(m)add('cover',()=>cover(m));add('shield',()=>brace());add('taunt',()=>taunt())}
if(h.cls=='rook'){const a=A();if(held())add('throw',()=>hurl(a));if(m&&hookable(m))add('hook friend',()=>{letGo();hook(m)});add('guard',()=>guard());const Y=[...yankable().keys()];if(Y.length){const k=pick(Y);add('yank',()=>yank(tc(k%TW),tf((k/TW)|0)))}if(linkable(f)){const w=anchors(f);if(w.length)add('wallchain',()=>chainWall(f,pick(w)))}}
if(h.cls=='mimic'){const a=pick([0,1,2,3,4,5,6,7])*Math.PI/4;if(!h.chair)add('roll',()=>rollTo(a));if(!h.chair)add('chair',()=>beChair())}
if(h.cls=='painter'){const x=h.tx+((Math.random()*11)|0)-5,y=h.ty+((Math.random()*9)|0)-4;if(doorFits(x,y))add('paint',()=>paintDoor(tc(x),tf(y),(Math.random()*8)|0))}
if(h.cls=='magnet'){if(!f.mag&&los(h,f)&&Math.hypot(f.x-h.x,f.y-h.y)<MGR)add('mark',()=>markMag(f,Math.random()<.5?1:-1));add('snap',()=>snapAll());add('repel',()=>repel())}
if(h.cls=='mage'&&!newE)for(const i of[0,1,2,3,4,5])if(knows(i)&&price(i).c<=h.mana){if(i==3)add('shadow',()=>cast(3,h.x,h.y));else{if(Math.hypot(f.x-h.x,f.y-h.y)<95)add('cast '+i,()=>cast(i,f.x,f.y));if(m&&i&&i!=1&&FR[i]&&los(h,m)&&Math.hypot(m.x-h.x,m.y-h.y)<120)add('bless '+i,()=>bless(i,m))}}
return o};
const choose=h=>{let o=Bot.moves(h);if(!wild)return o[0]&&o[0][0]>=.3?o[0]:null;o=[...o,...extra(h)];if(!o.length)return null;const by={};for(const q of o)(by[q[2]]=by[q[2]]||[]).push(q);const K=Object.keys(by);return pick(by[pick(K)])};
let hits=[];const hurt0=hurt;hurt=(u,n,why)=>{const h0=u.hp,e=mob.find(q=>q.act);hurt0(u,n,why);const l=h0-Math.max(0,u.hp);if(l>0&&!u.bad)hits.push([u,l,e,e?e.kind+' '+(e.plan&&e.plan.k):'the room',String(why||'').replace(/^(You|Bram|Fenn|Wren|Odd|Ember|Rook|[A-Z][a-z]+)\\b/,'%').slice(0,60)])};const said2=[],hud1=$('tip');new MutationObserver(()=>{const t=hud1.textContent;if(t&&said2.at(-1)!=t){said2.push(t);if(said2.length>14)said2.shift()}}).observe(hud1,{childList:true,characterData:true,subtree:true});const snap1=()=>new Map([...team,...bones,...mob].map(u=>[u,{hp:Math.max(0,u.hp),s:st(u),h:!!u.hang,x:u.tx,y:u.ty}]));
const E={};let k=0;
while(one?!k:performance.now()-T<T0){const[a,c]=pairs[k%pairs.length],seed=one||(1+Math.random()*2e9)|0;k++;reseed(seed);setNew(seed%2);errs.length=0;for(const q of Object.keys(E))delete E[q];const P=a+'+'+c;const R=D.pair[P]=D.pair[P]||{fights:0,lost:0,turns:0,acts:0,hp:0};
let tell=[];const note=s=>{tell.push(s);if(one)story.push(s)};
for(const q in lately)delete lately[q];beginRun({cls:a,mate:c,n:one&&one.n||1+(seed%10)});intro=null;for(const u of mob)u.drop=0;if(wild){for(const u of team)u.hp=u.max=u.max*3;for(const u of mob)u.hp=u.max=u.weak?u.hp+3:u.hp*2;refresh()}
const rm=run.n,where=rooms[ri].name;note('ROUND '+rm+' '+where+': '+line());let dead=0,t=0;
const judge=(who,mv)=>{const bad=look1(mv);for(const e of errs.splice(0))bad.push(['the game threw an error: '+e.split('\\n')[0],'']);for(const[q,u]of bad){const id=q+'|'+u;if(E[id])continue;E[id]=1;const B=D.bad[q]=D.bad[q]||{n:0,after:{},who:{},pairs:{},eg:[]};B.n++;const m=who+' '+mv;B.after[m]=(B.after[m]||0)+1;B.who[u]=(B.who[u]||0)+1;B.pairs[P]=(B.pairs[P]||0)+1;if(B.eg.length<4)B.eg.push({pair:P,seed,where,step:tell.length,last:tell.slice(-3)});if(one)story.push('   !!!! '+q+' ['+u+']')}};
judge('the','start');
for(;t<(wild?10:30)&&!over&&!dead;t++){let quiet=0;for(let i=0;i<14&&!over;i++){const h=hero,nx=()=>team.find(u=>u!=h&&u.hp>0&&u.ap>0&&!u.sk);if(h.ap<=0||h.hp<=0||h.sk||(wild&&Math.random()<.25&&nx())){const q=nx();if(!q){if(h.ap>0&&h.hp>0&&!h.sk);else break}else{switchTo(q);if(hero!=q)break;continue}}
 const m=choose(hero);if(!m){hero.sk=1;continue}const w=hero,ap=w.ap,b=snap1(),hn=(w.hands||[]).length,mk=w.cls+' '+m[2];
 let thr='';try{m[1]()}catch(e){thr=String(e.stack||e).slice(0,300);errs.push(thr)}const ok=await go1();D.acts++;R.acts++;
 const M=D.mv[mk]=D.mv[mk]||{n:0,dmg:0,kills:0,off:0,friend:0,nothing:0,moved:0,does:{}};M.n++;let any1=0;
 for(const[u,q]of b){const l=q.hp-Math.max(0,u.hp);if(u.bad){if(l>0){M.dmg+=l;any1=1}if(q.hp>0&&u.hp<=0){M.kills++;if(q.h||u.x<0)M.off++}if(q.x!=u.tx||q.y!=u.ty){M.moved++;any1=1}}else if(l>0){M.friend+=l;any1=1}else if(u!=w&&l<0)any1=1;for(const s of st(u))if(!q.s.includes(s)){any1=1;if(u.bad)M.does[s]=(M.does[s]||0)+1}for(const s of q.s)if(u.bad||u!=w){const Z=D.with[s]=D.with[s]||{};Z[mk]=(Z[mk]||0)+1}}
 const spent=w.ap!=ap||(w.hands||[]).length!=hn;if(!spent&&!any1)M.nothing++;
 note(w.cls+' '+m[2]+' | '+$('tip').textContent+'\\n      '+line());
 if(!ok){errs.push('');errs.pop();judge(w.cls,m[2]);const B=D.bad['the game froze']=D.bad['the game froze']||{n:0,after:{},who:{},pairs:{},eg:[]};B.n++;B.after[mk]=(B.after[mk]||0)+1;B.pairs[P]=(B.pairs[P]||0)+1;if(B.eg.length<4)B.eg.push({pair:P,seed,where,last:tell.slice(-3)});dead=1;break}
 if(!over)judge(w.cls,m[2]);if(!spent&&++quiet>3){w.sk=1;quiet=0}}
 for(const u of team)u.sk=0;if(over||dead)break;D.turns++;for(const e of foes())e.told=!!(e.sure&&e.plan&&e.plan.tg);const b=snap1(),told=new Map(team.filter(u=>u.hp>0&&!u.hang).map(u=>[u,{inc:u.inc||0,edge:u.edge,burn:u.burning||hotTile(u.tx,u.ty),chair:u.chair,hid:u.hidden,up:st(u).join(' ')}])),wx1=wx?1:0,plans=foes().map(e=>[e,e.plan&&e.plan.k]);said2.length=0;hits=[];endTurn();const ok=await go1();await 0;note('enemies | '+$('tip').textContent+'\\n      '+line());
 let hurt1=0;for(const[u,q]of b)if(!u.bad)hurt1+=Math.max(0,q.hp-Math.max(0,u.hp));D.n.taken=(D.n.taken||0)+hurt1;D.told=D.told||{turns:0,same:0,less:0,more:0,surprise:0,by:{},surprises:{}};for(const[u,q]of told){const l=b.get(u).hp-Math.max(0,u.hp),z=D.told;z.turns++;if(l==q.inc)z.same++;else if(l<q.inc)z.less++;else{z.more++;const over1=l-q.inc,why=q.inc?'':'0 shown';if(over1>=3&&!q.burn&&!q.edge){z.surprise++;const Z={};for(const[v,n,e,w,y]of hits)if(v==u&&!(e&&e.told&&e.plan&&e.plan.tg==u&&n<=(e.plan.dmg||3))){const id=e?w+(e.told?' (more than it said)':''):'room: '+(y||said2.at(-1)||'?').slice(0,45);Z[id]=(Z[id]||0)+n}for(const w in Z)z.surprises[w]=(z.surprises[w]||0)+Z[w];const w=foes().concat(mob.filter(e=>e.hp<=0)).filter(e=>e.plan).map(e=>e.kind+' '+(plans.find(p=>p[0]==e)||[])[1]);const id=(q.inc?'some':'nothing')+' shown, '+(u.hp<=0?'died':'hurt');z.by[id]=(z.by[id]||0)+1;if((z.eg=z.eg||[]).length<(u.hp<=0&&!q.inc?14:3))z.eg.push({died:u.hp<=0,first:team.some(v=>v!=u&&v.hp<=0&&told.has(v)),hits:hits.filter(h=>h[0]==u).map(h=>h[3]+' '+h[1]),pair:P,seed,where,who:u.cls,shown:q.inc,lost:l,state:q.up,wx:wx1,plans:w,said:[...said2],last:tell.slice(-2)})}}}for(const[e,p]of plans){const F=D.foe[e.kind]=D.foe[e.kind]||{turns:0,plans:{}};F.turns++;F.plans[p]=(F.plans[p]||0)+1}
 if(!ok){judge('enemies','turn');const B=D.bad['the game froze']=D.bad['the game froze']||{n:0,after:{},who:{},pairs:{},eg:[]};B.n++;B.after['enemies turn']=(B.after['enemies turn']||0)+1;B.pairs[P]=(B.pairs[P]||0)+1;if(B.eg.length<4)B.eg.push({pair:P,seed,where,last:tell.slice(-3)});dead=1;break}
 if(!over)judge('enemies','turn');if(t%3==0)await new Promise(r=>setTimeout(r))}
D.fights++;R.fights++;const lost=!pals().length;R.lost+=lost?1:0;R.turns+=t+1;R.hp+=team.reduce((q,u)=>q+Math.max(0,u.hp),0)/team.reduce((q,u)=>q+u.max,0);const Q=D.room[rm+' '+where]=D.room[rm+' '+where]||{fights:0,lost:0,turns:0};Q.fights++;Q.lost+=lost?1:0;Q.turns+=t+1;
if(dead)lock=false;try{endFight()}catch(e){}await new Promise(r=>setTimeout(r))}
return one?story:D})`;
const ALL=['mage','rook','thief','warrior','archer','painter','magnet','executioner','mimic'],PAIRS=[];for(let i=0;i<9;i++)for(let j=i+1;j<9;j++)PAIRS.push(i+j&1?[ALL[i],ALL[j]]:[ALL[j],ALL[i]]);
if(process.argv[2]=='work'||process.argv[2]=='show'){const{page}=require('./lib.js'),[,,w,x,y,z]=process.argv;(async()=>{const show=w=='show',{b,p}=await page('clash'+(show?'show':x),undefined,{seed:1});
const pairs=show?[x.split(',')]:PAIRS.filter((_,i)=>i%4==+x-1),out=await p.evaluate(([g,a])=>EV(g)(a),[GAME,[pairs,+y*1000,z||'wild',show?+y:0]]);await b.close();
if(show)console.log(out.join('\n'));else fs.writeFileSync(path.join(__dirname,'out','clash'+x+'.part'),JSON.stringify(out))})()}
else(async()=>{const sec=process.argv[2]||'50',mode=process.argv[3]||'wild',O=path.join(__dirname,'out');
await Promise.all([1,2,3,4].map(i=>new Promise(r=>{try{fs.unlinkSync(path.join(O,'clash'+i+'.part'))}catch{}const c=spawn('node',[__filename,'work',i,sec,mode],{stdio:'inherit'});c.on('close',r)})));
const add=(a,b)=>{for(const k in b){if(Array.isArray(b[k]))a[k]=[...(a[k]||[]),...b[k]].slice(0,6);else if(typeof b[k]=='object')add(a[k]=a[k]||{},b[k]);else if(typeof b[k]=='number')a[k]=(a[k]||0)+b[k];else a[k]=b[k]}return a};let D={};
for(const i of[1,2,3,4]){const f=path.join(O,'clash'+i+'.part');if(fs.existsSync(f)){add(D,JSON.parse(fs.readFileSync(f)));fs.unlinkSync(f)}else console.log('BAD  worker '+i+' brought nothing back')}
fs.writeFileSync(path.join(O,'clash-'+mode+'.json'),JSON.stringify(D,null,1));
const top=(o,n=4)=>Object.entries(o).sort((a,b)=>b[1]-a[1]).slice(0,n).map(([k,v])=>k+' '+v).join(', ');
console.log(mode+': '+D.fights+' fights, '+D.acts+' moves, '+D.turns+' enemy turns, '+Object.keys(D.pair).length+' pairs');
for(const[k,B]of Object.entries(D.bad||{}).sort((a,b)=>b[1].n-a[1].n))console.log('\n'+String(B.n).padStart(4)+'x '+k+'\n      after: '+top(B.after,5)+'\n      who:   '+top(B.who)+'\n      see:   node tests/clash.js show '+B.eg[0].pair.replace('+',',')+' '+B.eg[0].seed+' '+mode);
if(D.told){const z=D.told;console.log('\nThe red number: right '+Math.round(100*z.same/z.turns)+'%, too high '+Math.round(100*z.less/z.turns)+'%, too low '+Math.round(100*z.more/z.turns)+'%. Off by 3 or more: '+z.surprise+' of '+z.turns+' ('+top(z.by)+')\n  who did it: '+top(z.surprises,30))}
process.exit(Object.keys(D.bad||{}).length?1:0)})();
