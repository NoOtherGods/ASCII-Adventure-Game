module.exports=[
['magnet snap',['magnet','mage',7,[['bandit',10,13],['bandit',15,13],['bandit',15,14]],[8,13],[5,16]],`markMag(e,1);await drain();markMag(e2,-1);await drain();x.push(mob.map(f=>f.mag));W.ap=3;snapAll();await drain();x.push(mob.map(f=>P(f)+' '+f.hp))`],
['magnet lone',['magnet','mage',7,[['bandit',12,13]],[8,13],[5,16]],`e.mag=-1;snapAll();await drain();x.push(P(e),e.hp);e.mag=1;snapAll();await drain();x.push(P(e),e.hp)`],
['magnet same',['magnet','mage',7,[['bandit',12,13],['bandit',14,13]],[8,13],[5,16]],`e.mag=e2.mag=1;snapAll();await drain();x.push(mob.map(P));W.ap=2;set(e,9,13);repel();await drain();x.push(P(e),e.hp)`],
['executioner exact',['executioner','mage',7,[['runt',9,13],['runt',9,14],['runt',7,13],['bandit',14,5]],[8,13],[5,16]],`W.num=1;refresh();cleave();await drain();x.push('foes '+foes().length,'ap '+W.ap,'max '+W.max2)`],
['executioner pick',['executioner','mage',7,[['bandit',9,13]],[8,13],[5,16]],`const o=[];for(let i=0;i<5;i++){armSpell(0);o.push(W.num)}x.push(o.join());e.hp=6;W.num=4;axe(e);await drain();x.push(e.hp,over);`],
['executioner lock',['executioner','mage',7,[['bandit',9,13]],[8,13],[5,16]],`e.hp=10;nick(e);await drain();x.push(e.hp);armSpell(0);x.push(W.num);strike(e);await drain();x.push(e.hp,W.ap)`],
['mimic chair',['mimic','mage',7,[['bandit',12,13]],[8,13],[3,16]],`beChair();await drain();x.push('hid '+W.hidden,row(W));foe=e;plan();endTurn();await drain();x.push(e.hp,'stun '+e.stun,'chair '+W.chair,P(e))`],
['mimic tongue chair',['mimic','mage',7,[['bandit',12,13]],[8,13],[3,16]],`beChair();await drain();tongue(e);await drain();x.push(e.hp,P(e),'chair '+W.chair)`],
['mimic roll',['mimic','mage',7,[['runt',9,13],['runt',10,13],['bandit',13,13]],[8,13],[3,16]],`rollTo(0);await drain();x.push(P(W),mob.map(f=>P(f)+' '+f.hp))`],
['mimic swallow',['mimic','mage',7,[['runt',9,13],['bandit',13,13]],[8,13],[3,16]],`W.hp=4;swallow(e);await drain();x.push(W.hp,foes().length)`]];
