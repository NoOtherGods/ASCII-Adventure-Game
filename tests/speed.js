// How much work one frame is, on the processor only: the drawing itself needs a real graphics card. Lower is better.
//   GAME=game.html node tests/speed.js
const { page } = require('./lib.js');
(async () => {
  const { b, ev } = await page(
    'speed_' + (process.env.GAME || 'game.html').replace('.html', ''),
    { width: 844, height: 390 },
    { seed: 1 },
  );
  const out =
    await ev(`(async()=>{for(const k of ['drawArrays','texImage2D','texSubImage2D','clear'])gl[k]=()=>{};window.requestAnimationFrame=()=>0;await new Promise(r=>setTimeout(r,300));Title.close();const out=[];
for(const r of [0,3,4,7]){reseed(5);run=null;mine='mage';who2='rook';ri=r;room=rooms[r];startFight(true);intro=null;let T=performance.now();const l=[];for(let i=0;i<240;i++){const a=performance.now();frame(T+=16.7);l.push(performance.now()-a)}l.sort((a,b)=>a-b);out.push(room.name+' usually '+l[120].toFixed(2)+' ms, worst '+l[237].toFixed(1))}
const a=performance.now();for(let i=0;i<rooms.length;i++)load(i);out.push('painting every room '+Math.round(performance.now()-a)+' ms');return out.join(' | ')})()`);
  console.log(process.env.GAME || 'game.html', out);
  await b.close();
})();
