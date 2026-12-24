const near=`const edge=(()=>{for(let y=5;y<RH/TS-1;y++)for(let x=2;x<RW/TS-2;x++)for(const[a,b]of DIRS)if(walk(x,y)&&walk(x-a,y-b)&&vt(x+a,y+b)&&!hotTile(x,y)&&!hotTile(x-a,y-b))return[x,y,a,b]})();const[X,Y,a,b]=edge;x.push('edge '+edge);`;
module.exports=[
['mage big hit flies',['mage','rook',7,[['bandit',10,13]],[9,13],[5,16]],`e.hp=16;hurt(e,5);await landed2();x.push(P(e),e.hp,Object.keys(e).filter(k=>['sent','flying','thrown','fly'].includes(k)&&e[k]))`],
['mage small hit stays',['mage','rook',7,[['bandit',10,13]],[9,13],[5,16]],`hurt(e,4);await landed2();x.push(P(e),e.hp)`],
['mage body hit',['mage','rook',7,[['bandit',10,13],['bandit',12,13]],[9,13],[5,16]],`hurt(e,6);await landed2();x.push(P(e),e.hp,P(e2),e2.hp)`],
['mage corpse',['mage','rook',7,[['bandit',10,13],['bandit',12,13]],[9,13],[5,16]],`e.hp=5;hurt(e,5);await landed2();x.push(e.hp,e2.hp,corpses.map(c=>[c.x/16|0,c.y/16|0]))`],
...[3,5].map(r=>['mage edge '+r,['mage','rook',r,[['bandit',10,10],['bandit',11,11]],[2,8],[3,8]],near+`set(me,X-a,Y-b);set(e,X,Y);x.push(flySays(flight1(e,5)));hurt(e,5);await landed2();x.push('hp '+e.hp,'foes '+foes().length)`]),
...[3,5].map(r=>['mage captain '+r,['mage','rook',r,[['captain',10,10]],[2,8],[3,8]],near+`set(e,X-a,Y-b);set(me,X,Y);set(mate,2,2);e.plan={k:'slash',n:'',tg:me,dmg:4};refresh();x.push('warn '+me.edge,me.inc,e.sure);const q=e.fling;endTurn();await drain();x.push(me.hp,'hang '+!!me.hang,q&&q.hit,P(me))`]),
['mage captain guard',['mage','rook',7,[['captain',10,13]],[9,13],[5,16]],`me.guard=1;e.plan={k:'slash',n:'',tg:me,dmg:4};refresh();x.push(me.inc);endTurn();await drain();x.push(P(me),me.hp)`],
['warrior payback',['warrior','mage',7,[['bandit',9,13],['bandit',9,14]],[8,13],[5,16]],`W.rage=4;payback(0);await drain();x.push(mob.map(f=>P(f)+' '+f.hp))`],
['executioner number',['executioner','mage',7,[['bandit',9,13],['bandit',11,13]],[8,13],[5,16]],`e.hp=4;W.num=3;nick(e);await drain();x.push(e.hp,e2.hp)`],
['mage boss',['mage','rook',9,[['boss',10,10]],[9,10],[5,12]],`e.hp=30;hurt(e,7);await landed2();x.push(P(e),e.hp)`]];
