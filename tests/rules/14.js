const E="x.push('hp '+mob.map(f=>f.hp+'@'+P(f)))";
module.exports=[
['fire direct + ring',['mage','warrior',7,[['bandit',12,13],['bandit',13,14],['bandit',12,12],['bandit',15,13]],[8,13],[5,16]],`for(const f of mob)f.hp=f.max=20;cast(0,e.x,e.y);await drain();${E}`],
['fire in the middle',['mage','warrior',7,[['bandit',11,12],['bandit',13,12],['bandit',11,14],['bandit',13,14]],[7,13],[5,16]],`for(const f of mob)f.hp=f.max=20;cast(0,tc(12),tf(13));await drain();${E}`],
['shield ends turn',['warrior','mage',7,[['bandit',14,5]],[8,13],[5,16]],`brace();await drain();x.push('ap '+W.ap,'left '+W.left,'now '+hero.cls,'brace '+(W.brace!=null))`],
['shield vs fire and friend',['warrior','mage',7,[['bandit',14,5]],[8,13],[5,16]],`brace();await drain();const h=W.hp;hurt(W,2,'You burned yourself.');hurt(W,3,'zap');x.push('lost '+(h-W.hp),'rage '+W.rage)`],
['shield vs hex + reset',['warrior','mage',7,[['caller',12,13]],[8,13],[5,16]],`e.plan={k:'hex',n:'',dmg:2,tg:W,x:W.x,y:W.y};brace();await drain();const h=W.hp;endTurn();await drain();x.push('lost '+(h-W.hp),'rage '+W.rage,'brace '+W.brace,'ap '+W.ap);const h2=W.hp;hurt(W,2,'x');x.push('open again '+(h2-W.hp))`]];
