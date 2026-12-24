module.exports=[
['mage gust',['mage','rook',7,[['bandit',10,13],['hound',11,14]],[8,13],[5,16]],`x.push('gifts '+gifts());ri=3;x.push(gifts()+' slot '+[2,3,4,6,7,8].map(driftSlot));gust(0);await drain();x.push(mob.map(f=>P(f)+' '+f.hp),W.mana)`],
['mage gust fire',['mage','rook',7,[['bandit',11,13]],[8,13],[5,16]],`ignite(tc(9),tf(13),1,0,true);gust(0);await drain();x.push(P(e),e.hp,'fire at 10 '+(burn[ci(tc(10),tf(13))]>0))`],
['mage flare',['mage','rook',7,[['bandit',11,13],['bandit',14,5]],[8,13],[5,16]],`ignite(e.x,e.y-2,1,0,true);x.push(flareHits().length);flare();await drain();x.push(e.hp,e2.hp,'b '+e.burning)`],
['mage buttons',['mage','rook',7,[['bandit',11,13]],[8,13],[5,16]],`for(ri of[0,3,4,5,6,7,8,9]){hud();x.push(ri+': '+[0,1,4,5,2,3,6,7,8].filter(i=>!$('c'+i).hidden).map(i=>$('c'+i).textContent).join(' '))}`]];
