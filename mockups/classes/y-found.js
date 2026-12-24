// ---------- Who you know. The real game starts with three people; the rest are out there, and you only meet them by going out alone ----------
// Dev and the demo have everybody from the start
let LOCKS=/^(next\.)?firelight-rooms\.pages\.dev$/.test(location.hostname)||location.hash=='#locks';
const FIRST3=['mage','warrior','archer'],MEET=[['rook','thief'],['executioner','magnet'],['mimic','painter']],WALK=2;
const known=()=>{const all=Object.keys(CLS);if(!LOCKS)return all;const k=read1('known');return all.filter(c=>FIRST3.includes(c)||Array.isArray(k)&&k.includes(c))},unmet=()=>Object.keys(CLS).filter(c=>!known().includes(c)),the=c=>CLS[c].n+', the '+CLS[c].role;
// Out alone you run into someone new, the simpler ones to play first. If you left with company, you only find people you know
const stranger=()=>{const no=unmet();if(run.solo&&!run.nu&&no.length){const t=MEET.find(t=>t.some(c=>no.includes(c)&&c!=run.cls));if(t){const c=any(t.filter(c=>no.includes(c)&&c!=run.cls));run.nu={c,left:WALK,fresh:2};return c}}return any(known().filter(c=>c!=run.cls))};
// After each round: how far is home?
function wayHome(t){const u=run.nu;if(!u)return'';if(u.fresh==2){u.fresh=1;return''}const n=CLS[u.c].n;if(run.mate!=u.c&&run.cls!=u.c){run.nu=null;run.solo=0;t.push(n+' didn’t make it home this time. Go out alone again and you might find '+n+', or somebody else.');return''}
  if(run.n==10)u.left=u.fresh=0;
  if(u.fresh){u.fresh=0;t.push((run.cls==u.c?'Get '+n+' home, even if it’s just you now.':n+' owes you one. Get '+n+' home and '+n+' will stick around.')+' It’s '+u.left+' rounds back.');return''}if(u.left>0)u.left--;if(u.left>0){t.push((run.cls==u.c?'Keep going.':n+' is still with you.')+' One more round and you’re home.');return''}
  t.push('You can see the inn from here.');return`<button data-i="nuhome" class="hot1">Take ${n} home</button>`}
function madeIt(c){const k=known();if(!k.includes(c))keep1('known',[...k,c]);const o=read1('inn');keep1('inn',[c,...(Array.isArray(o)?o:[]).filter(q=>q!=c)]);run=null;store();shut();load(0);sfx('win');const left=unmet().length;panel(`<h2>${CLS[c].n} made it home!</h2><div class="cards inn">${innCard(c,'hi:'+c)}</div><p>You can go out as ${CLS[c].n} now, or bring ${CLS[c].n} with you.</p>${left?`<p class="note">${left} more ${left>1?'people are':'person is'} still out there somewhere.</p>`:'<p class="note">That’s everybody. The inn is full.</p>'}<div class="row"><button data-i="hi:${c}">Go out as ${CLS[c].n}</button><button data-i="leave">Stay a while</button></div>`)}
const HINTS=['There are a few empty chairs in here. Maybe somebody’s out there on their own.','People who go out alone don’t always come back alone.','You might meet somebody new if you go out by yourself.'],hint=()=>LOCKS&&unmet().length?HINTS[(read1('hintn')||0)%3]:'';
const strangers=()=>{const l=unmet();return l.length?`<div class="unmet" aria-label="${l.length} people you haven’t met"><span>${l.map(c=>`<img src="${face1(c)}" alt="">`).join('')}</span><small>${hint()}</small></div>`:''};
{const s=document.createElement('style');s.textContent='.unmet{display:flex;align-items:center;gap:12px;margin:8px 0;padding:8px 10px;border:2px dashed #4a3a34;text-align:left}.unmet span{display:flex;flex:none}.unmet img{width:30px;height:36px;object-fit:contain;image-rendering:pixelated;filter:brightness(0) drop-shadow(0 0 1px #c8842e);margin-right:-5px}.unmet small{font-size:15px;line-height:1.25;color:#e8c890}#loot .solo{border-color:#c8842e}#loot .hot1{background:var(--hot);color:#1c0d08}';document.head.append(s)}
$('loot').addEventListener('click',e=>{const b=e.target.closest('button');if(b&&b.dataset.i=='nuhome'&&run&&run.nu){e.stopImmediatePropagation();madeIt(run.nu.c)}},true);

// ---- Somebody you've just run into fights their own fight. You're only a team once it's over and you say yes ----
let theirs=0,acting=null,turnId=0;const onTheirOwn=()=>!!(fight&&run&&run.meet&&mate&&mate.late&&team.includes(mate));
{const act0=doAct,turn0=endTurn,deal0=dealFight,fresh0=refresh;
  doAct=(...a)=>acting=act0(...a);
  dealFight=(...a)=>{theirs=0;turnId++;deal0(...a);if(onTheirOwn()){mate.ap=mate.left=0;lead=me;refresh()}};
  // You're down and they're still up: they fight on without you
  refresh=()=>{fresh0();if(onTheirOwn()&&me.hp<=0&&mate.hp>0&&!over&&!theirs){const id=turnId;setTimeout(()=>{if(id==turnId&&onTheirOwn()&&me.hp<=0&&!over&&!lock&&!theirs)endTurn()},600)}};
  endTurn=async()=>{if(lock||over||theirs)return;const own=onTheirOwn();if(own&&mate.hp>0){const id=turnId;await theirTurn();if(over||id!=turnId)return}await turn0();if(own&&!over&&onTheirOwn()){mate.ap=mate.left=0;if(me.hp>0)lead=me;refresh()}}}
async function theirTurn(){const id=turnId,u=mate,mark=n=>{lead=hero=u;u.left=n};theirs=1;lock=true;u.ap=2;mark(paceOf(u));say(u.n+' fights on.');try{refresh();lock=true;await wait(.3);
  for(let i=0,same=0;i<8&&!over&&u.hp>0&&(u.ap>0)&&same<2;i++){lead=hero=u;const ap=u.ap,at0=u.tx+','+u.ty;lock=false;refresh();const o=Bot.moves(u);if(!o.length||o[0][0]<.3)break;acting=null;Track.as('on their own, '+o[0][2]);o[0][1]();if(acting)await acting;if(id!=turnId)return;lock=true;if(u.ap==ap&&u.tx+','+u.ty==at0)same++;await wait(.15)}}
  finally{if(id!=turnId)return;theirs=0;spell=-1;kickO=null;u.ap=u.left=0;lead=me.hp>0?me:u;lock=false;if(!over)refresh();else hud()}}
const joinRow=()=>{const c=CLS[run.mate];return`<button data-i="join" class="hot1">Team up with ${c.n}</button><button data-i="nojoin">Go on alone</button>`},joinPanel=()=>{load(0);$('hud').hidden=true;panel(`<h2>${CLS[run.mate].n} wants to come along.</h2><div class="cards inn">${innCard(run.mate,'join')}</div><div class="row">${joinRow()}</div>`)};
$('loot').addEventListener('click',e=>{const b=e.target.closest('button'),i=b&&b.dataset.i;if(!run||i!='join'&&i!='nojoin')return;e.stopImmediatePropagation();run.join=0;if(i=='nojoin'){run.mate=null;run.nu=null;run.lone=0}nextRound()},true);
