// Throws people around every room and counts body pixels that go missing: painted under the floor, or hidden by furniture they're not behind.
//   node tests/ragdoll.js           check           node tests/ragdoll.js --pics    also saves close-ups to tests/out
const { page } = require('./lib.js');
const pics = process.argv.includes('--pics');
const work = async k => {
  const { b, p } = await page('rag' + k, { width: 1000, height: 640 }, { seed: 1 });
  p.on('console', m => process.argv.includes('-v') && /hidden/.test(m.text()) && console.log(m.text()));
  const out = await p.evaluate(
    ([k, pics]) =>
      EV(`(async([k,pics])=>{window.requestAnimationFrame=()=>0;await new Promise(r=>setTimeout(r,300));Title.close();let clock=0;const res=[],shots=[],D=gl.drawArrays;let on=0;gl.drawArrays=function(...a){if(on)return D.apply(gl,a)};
const K=['bandit','archer','shield','caller','captain','hound'];
for(let i=k;i<rooms.length;i+=4){if(!rooms[i].fight)continue;reseed(3+i);run=null;mine='warrior';who2='archer';ri=i;room=rooms[i];startFight(true);intro=null;wxKind='calm';fogs=[];hold=0;
 mob.length=0;const spots=[];for(let y=6;y<17;y++)for(let x=2;x<(RW>>4)-2;x++)if(walk(x,y)&&!stood(x,y)&&!hotTile(x,y))spots.push([x,y]);
 K.forEach((q,j)=>{const s=spots[((j+1)*spots.length/7)|0];mob.push(unit(q,...s))});for(const e of mob)e.plan={k:'idle',n:''};
 clock=Math.max(clock,performance.now())+5e4;let T=clock,px=0,lost=0,low=0,cutoff=0,still=0,stillPx=0,many=0,sink=0,wall=0,n=0,worst=0;
 for(let f=0;f<20;f++)frame(T+=16.7);
 for(let round=0;round<(pics?1:4);round++){
  for(const u of [...mob,...team]){const s=spots[(Math.random()*spots.length)|0];u.x=tc(s[0]);u.y=tf(s[1]);Rig.reset(u)}
  frame(T+=16.7);frame(T+=16.7);
  for(const u of [...mob,...team]){const a=Math.random()*6.28,v=80+Math.random()*130;Rig.launch(u,[Math.cos(a)*v,Math.sin(a)*v*2,90+Math.random()*90])}
  for(let f=0;f<150;f++){on=pics&&round==0&&[12,34,59,84].includes(f);frame(T+=16.7);if(on){on=0;const c=document.createElement('canvas');c.width=cv.width;c.height=cv.height;c.getContext('2d').drawImage(cv,0,0);shots.push([room.name+'-'+f,c.toDataURL()])}if(f%5)continue;
   for(const u of [...mob,...team]){const R=Rig.get(u);if(!R.rag&&R.up==null)continue;const i=u.cell,B=boxA.subarray(i*4,i*4+4);if(B[2]<0)continue;n++;let miss=0,tot=0;
    if(B[0]<=0||B[1]<=0||B[2]>=BW-1||B[3]>=BH-1)cutoff++;
    if(R.rag){R.rag.p.forEach((q,j)=>{if(q[2]<R.rag.r[j]-.05)sink++;if(q[2]<20&&!free(q[0],q[1]/2)&&!gap0(((q[1]/2)|0)*W+(q[0]|0)))wall++})}
    for(let y=B[1];y<=B[3];y++)for(let x=B[0];x<=B[2];x++){const c=(y*BW*16+i*BW+x)*4;if(!Rig.sheet[c+3])continue;const X=Math.floor(u.x)-BX+x,Y=Math.floor(u.y)-BY+y;if(X<0||Y<0||X>=W||Y>=H)continue;tot++;
     const g=(Y*W+X)*4,h=nrm[g+2],mk=nrm[g+3];const L=Rig.sheet[c+BW*16*BH*4+2],gy=L?(L-128)/2+7:Math.max(0,y-BY);
     if(mk==3||mk==4)continue;const hid=u.y+gy<Y+h-.5&&!(L&&h<6);if(hid){miss++;if(h<6)low++}}
    if(!R.rag||R.rag.sp<30){stillPx+=tot;still+=miss;if(miss/tot>.12){many++;if(many<3)console.log(room.name,u.kind||u.cls,'at',u.x|0,u.y|0,'hidden',(miss/tot).toFixed(2),R.rag?'lying':'getting up '+R.up.toFixed(2),'hips',R.rag&&R.rag.p[0].map(v=>v|0))}}px+=tot;lost+=miss;worst=Math.max(worst,miss/tot)}
}}
 res.push([room.name,n,(100*lost/px).toFixed(2),(100*low/px).toFixed(2),(100*still/stillPx).toFixed(2)+'% of those lying still, '+many+' badly',cutoff,sink,wall]);}
return[res,shots]})`)([k, pics]),
    [k, pics],
  );
  await b.close();
  return out;
};
(async () => {
  const all = await Promise.all([0, 1, 2, 3].map(work));
  let bad = 0;
  for (const [res, shots] of all) {
    for (const [n, c, lost, low, worst, cut, sink, wall] of res) {
      const no = +low > 0.05 || parseFloat(worst) > 5 || cut || sink;
      bad += no ? 1 : 0;
      console.log(`${no ? 'BAD ' : 'ok  '} ${n}: ${c} bodies looked at, ${lost}% of them hidden (${low}% under the floor, ${worst}), cut off ${cut}, sunk ${sink}, in walls ${wall}`);
    }
    for (const [n, d] of shots) require('fs').writeFileSync('rag_' + n.replace(/ /g, '-') + '.png', Buffer.from(d.split(',')[1], 'base64'));
  }
  process.exit(bad ? 1 : 0);
})();
