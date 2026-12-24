// Whole runs played by bots with frozen dice, written down turn by turn, against the last approved version.
// Catches anything that changes how the game plays, however small.
// node tests/replay.js        check        node tests/replay.js --save     approve
const fs=require('fs'),path=require('path'),{page}=require('./lib.js'),D=path.join(__dirname,'runs');
const save=process.argv.includes('--save'),RUNS=[['warrior','archer',1],['archer','thief',2],['thief','rook',3],['rook','mage',4],['mage','warrior',5],['painter','mimic',6],['mimic','executioner',7],['executioner','magnet',8],['magnet','painter',9],['warrior',null,10],['mage',null,11],['rook','warrior',12]];
const play=async([a,c,seed])=>{const name=a+'-'+(c||'alone'),{b,p}=await page('replay-'+name,undefined,{seed:1});
const got=await p.evaluate(([a,c,seed])=>EV(`(async([a,c,seed])=>{gl.texImage2D=()=>{};window.requestAnimationFrame=()=>0;await new Promise(r=>setTimeout(r,300));setNew(seed%2);intro=null;reseed(seed);const out=[];
const go1=async()=>{for(let i=0;i<1600;i++){hold=0;fightStep(1/20);fx(1/20);parts=[];art=[];for(let k=0;k<60;k++)await 0;if(!lock)return true}return false};
const now=()=>[...team,...mob].filter(u=>u.x>0||u.hp>0).map(u=>(u.bad?u.kind:u.cls)+'@'+u.tx+','+u.ty+' '+u.hp+(u.hang?'H':'')+(u.stun?'S':'')+(u.wet?'W':'')+(u.burning?'F':'')+(u.plan&&!over?'('+u.plan.k+')':'')).join(' ');
beginRun(c?{cls:a,mate:c}:{cls:a,n:1});intro=null;let left=26;
for(;left>0;){out.push('== room '+run.n+' '+rooms[ri].name);let t=0;for(;t<30&&!over&&left>0;t++,left--){for(let i=0;i<16&&!over;i++){const h=hero,nx=()=>team.find(u=>u!=h&&u.hp>0&&u.ap>0&&!u.sk);if(h.ap<=0||h.hp<=0||h.sk){const q=nx();if(!q)break;switchTo(q);continue}const o=Bot.moves(h);if(!o.length||o[0][0]<.3){h.sk=1;continue}const ap=h.ap,hn=(h.hands||[]).length;o[0][1]();if(!await go1()){out.push('STUCK '+o[0][2]);return out}out.push(h.cls+' '+o[0][2]+' | '+$('tip').textContent);if(h.ap==ap&&(h.hands||[]).length==hn&&!over&&hero==h&&(h.stk=(h.stk||0)+1)>3){h.sk=1;h.stk=0}}
for(const u of team)u.sk=0;if(over)break;endTurn();if(!await go1()){out.push('STUCK turn');return out}out.push('  '+now())}
if(!over)break;if(!pals().length){out.push('lost');break}const n=run.n;runEnd();const k=document.querySelector('#loot :is([data-i=next],[data-i=join])');if(!k||n>=10){out.push('end '+n);break}k.click();intro=null}
return out})`)([a,c,seed]),[a,c,seed]);await b.close();return[name,got]};
(async()=>{let bad=0,lines=0;const q=[...RUNS];await Promise.all([1,2,3,4].map(async()=>{for(let r;r=q.shift();){const[n,got]=await play(r),F=path.join(D,n+'.txt');lines+=got.length;if(save){fs.writeFileSync(F,got.join('\n')+'\n');continue}
const want=fs.existsSync(F)?fs.readFileSync(F,'utf8').trimEnd().split('\n'):[],i=got.findIndex((g,i)=>g!=want[i]);if(i>=0||got.length!=want.length){bad++;const k=i<0?got.length:i;console.log('BAD  '+n+' line '+(k+1)+'\n  was '+want[k]+'\n  now '+got[k])}}}));
console.log(save?'saved '+RUNS.length+' runs, '+lines+' lines':(bad?'BAD  ':'ok   ')+(RUNS.length-bad)+' of '+RUNS.length+' whole runs the same, '+lines+' lines');process.exit(bad?1:0)})();
