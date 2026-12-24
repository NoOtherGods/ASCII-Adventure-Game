const M=[['boss',13,12],['runt',12,12],['runt',12,13],['runt',14,5],['runt',11,6]];
module.exports=[
['mage bodyguard',['mage','rook',9,M,[16,12],[16,13]],`ri=9;hurt(e,5);x.push(e.hp,runts().length);hurt(e,5);x.push(runts().length);hurt(e,5);x.push('boss '+e.hp);hurt(e,99);x.push('over '+over,foes().length)`],
['mage orders',['mage','rook',9,M,[4,14],[5,15]],`waiting=4;const s=new Set();for(let i=0;i<30;i++){e.order='';round=2;foe=e;plan();s.add(e.plan.n+(e.plan.spots?' +'+e.plan.spots.length:''))}x.push([...s].join(' | '))`],
['mage turns',['mage','rook',9,M,[4,14],[5,15]],`waiting=4;for(const q of mob){foe=q;plan()}for(let i=0;i<5&&!over;i++){refresh();const l=e.plan.n,inc=team.map(u=>u.inc),h=team.map(u=>u.hp);endTurn();await drain();x.push('\\n  '+l+' inc '+inc+' lost '+team.map((u,i)=>h[i]-u.hp)+' runts '+runts().length+' w '+waiting+' at '+runts().map(P).join(' '));for(const u of team)if(u.hp>0)u.hp=u.max}`],
['mage stun boss',['mage','rook',9,M,[4,14],[5,15]],`for(const q of mob){foe=q;plan()}e.stun=1;refresh();const h=team.map(u=>u.hp);x.push(team.map(u=>u.inc));endTurn();await drain();x.push(team.map((u,i)=>h[i]-u.hp))`]];
