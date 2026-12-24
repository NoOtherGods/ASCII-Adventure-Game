const E="x.push('hp '+mob.map(f=>f.hp+'@'+P(f)+(f.booze?' oily':'')),'kegs '+props.filter(o=>o.k=='barrel').length)",K="const o=props.find(o=>o.k=='barrel');const ox0=o.x/16|0,oy0=o.y/16|0;const n0=props.filter(o=>o.k=='barrel').length;let d=null;for(const[a,b]of DIRS){const x1=ox0-a*2,y1=oy0-b*2;if(open(x1,y1)&&open(ox0-a*3,oy0-b*3)&&kegAt(x1+a*2,y1+b*2)){d=[a,b,x1,y1];break}}x.push('dir '+d,'before '+n0);set(e,d[2],d[3]);set(W,d[2]-d[0],d[3]-d[1]);refresh();";
module.exports=[
['shove into barrel',['warrior','mage',7,[['bandit',14,5]],[8,13],[5,16]],K+`lights.forEach(l=>l.on=false);shoveAt(e,d[0],d[1]);await drain();${E}`],
['shove into barrel by fire',['warrior','mage',7,[['bandit',14,5]],[8,13],[5,16]],K+`e.burning=1;shoveAt(e,d[0],d[1]);await drain();${E}`],
['charge odd angle',['warrior','mage',7,[['bandit',12,15]],[8,13],[5,16]],`const A=Math.atan2(2,4);const q=chargeLine(W,A);x.push('path '+q.p.join(' '),'hits '+(q.v&&q.v.kind));charge(A);await drain();x.push(P(W));${E}`],
['charge diagonal',['warrior','mage',7,[['bandit',11,16]],[8,13],[5,16]],`charge(Math.PI/4);await drain();x.push(P(W));${E}`],
['shield full round',['warrior','mage',7,[['caller',12,13],['bandit',10,13]],[8,13],[5,16]],`brace();await drain();const h=W.hp;hero=lead=mate;refresh();endTurn();await drain();await drain();x.push('lost '+(h-W.hp),'rage '+W.rage,'brace '+W.brace,'ap '+W.ap)`]];
