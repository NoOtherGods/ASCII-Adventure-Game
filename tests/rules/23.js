// Pin meets Rook's chains: whoever is nailed stays on the nail, and whatever moves them takes them off it
const row="let bx=0,by=0;for(let v=6;v<18&&!bx;v++)for(let k=3;k<14;k++)if([0,1,2,3,4,5,6].every(j=>walk(k+j,v)&&!hotTile(k+j,v)&&!unitAt(k+j,v))){let m=k+6;while(walk(m+1,v)&&!hotTile(m+1,v))m++;if(!open(m+1,v)&&!vt(m+1,v)&&!hotTile(m+1,v)){bx=m;by=v;break}}x.push('spot '+!!bx);e.hp=e.max=30;";
const hold="links.push({a:e,b:mate,n:1/0,len:1,hold:1});";
const who=['archer','rook',7,[['bandit',11,14]],[8,14],[2,5]];
module.exports=[
['archer pins who Rook holds, by a wall, then Rook walks',who,row+`set(e,bx,by);set(W,bx-3,by);set(mate,bx-1,by-1);if(!walk(bx-1,by-1))set(mate,bx-1,by);if(mate.ty==by)set(W,bx-3,by);${hold}refresh();const A=Math.atan2(e.y-W.y,e.x-W.x);pin(0);await drain();x.push('pin '+(e.pin||0),'held '+!!held(),'at wall '+(e.tx-bx));const a=P(e);hero=mate;mate.ap=2;refresh();{let f=0;walkTo(mate,[[mate.tx-1,mate.ty],[mate.tx-2,mate.ty]]).then(()=>f=1);for(let i=0;i<900&&!f;i++){hold=0;fightStep(.05);for(let k=0;k<6;k++)await 0}}refresh();x.push('nailed one moved '+(a!=P(e)),'pin '+(e.pin||0))`],
['archer pins who Rook holds, in the open',who,row+`set(e,bx-4,by);set(W,bx-6,by);set(mate,bx-4,by-1);${hold}refresh();pin(0);await drain();x.push('pin '+(e.pin||0),'held '+!!held(),'moved '+(e.tx-bx+4))`],
['archer pins someone chained short of the wall',who,row+`set(e,bx-2,by);set(W,bx-4,by);const w={post:1,hp:1,tx:bx-3,ty:by-1,x:tc(bx-3),y:tf(by-1)};links.push({a:e,b:w,n:3,len:1});refresh();pin(0);await drain();x.push('pin '+(e.pin||0),'from the wall '+(bx-e.tx))`],
['archer pins, then a shove tears them off the nail',who,row+`set(e,bx-1,by);set(W,bx-3,by);refresh();pin(0);await drain();x.push('pin '+(e.pin||0),'from the wall '+(bx-e.tx));{let f=0;push(e,-1,0,1).then(()=>f=1);for(let i=0;i<900&&!f;i++){hold=0;fightStep(.05);for(let k=0;k<6;k++)await 0}}refresh();x.push('then '+(bx-e.tx),'pin '+(e.pin||0))`],
['rook hooks a nailed one over',['rook','archer',7,[['bandit',11,14]],[8,14],[2,5]],row+`set(e,bx,by);set(W,bx-4,by);e.pin=2;e.nail=[bx,by];refresh();W.ap=2;hook(e);await drain();x.push('from the wall '+(bx-e.tx),'pin '+(e.pin||0))`]
];
