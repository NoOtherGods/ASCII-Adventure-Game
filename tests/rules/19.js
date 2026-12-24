module.exports=[
['held, friend far',['rook','mage',7,[['bandit',10,13]],[8,13],[2,5]],`foe=e;plan();const before=e.plan.n;links.push({a:e,b:W,n:1/0,len:1,hold:1});e.tx=9;e.x=tc(9);lead=W;refresh();x.push(before+' > '+e.plan.n,'inc '+W.inc);const h=W.hp;endTurn();await drain();x.push('lost '+(h-W.hp),'then '+(e.plan&&e.plan.n))`],
['held, friend near',['rook','mage',7,[['bandit',9,13]],[8,13],[9,12]],`links.push({a:e,b:W,n:1/0,len:1,hold:1});lead=W;foe=e;plan();refresh();x.push(e.plan.n);const h=W.hp,m=mate.hp;endTurn();await drain();x.push('rook lost '+(h-W.hp)+' friend lost '+(m-mate.hp))`],
['let go',['rook','mage',7,[['bandit',9,13]],[8,13],[2,5]],`links.push({a:e,b:W,n:1/0,len:1,hold:1});lead=W;foe=e;plan();refresh();const a=e.plan.n;letGo();refresh();x.push(a+' > '+e.plan.n)`],
['held archer',['rook','mage',7,[['archer',9,13]],[8,13],[2,5]],`links.push({a:e,b:W,n:1/0,len:1,hold:1});lead=W;foe=e;plan();refresh();x.push(e.plan.n);const h=W.hp;endTurn();await drain();x.push('rook lost '+(h-W.hp))`],
['held sleeper',['rook','mage',7,[['bandit',9,13]],[8,13],[2,5]],`e.dozing=1;foe=e;plan();links.push({a:e,b:W,n:1/0,len:1,hold:1});lead=W;refresh();x.push(e.plan.n)`]];
