const fly=(n)=>`hurt(e,${n});{let f=0;allDown().then(()=>f=1);for(let i=0;i<900&&!f;i++){hold=0;fightStep(.05);fx(.05);for(let k=0;k<6;k++)await 0}x.push(f?'':'HUNG')}`;
module.exports=[
['mage into books',['mage','rook',8,[['bandit',5,13]],[5,12],[9,18]],`x.push(TRIAL,decor.length,'open '+open(5,14),flySays(flight1(e,6)));${fly(6)}x.push(P(e),e.hp,decor.length,'open '+open(5,14))`],
['mage into tomb',['mage','rook',7,[['bandit',6,8]],[6,9],[9,16]],`x.push(decor.length,flySays(flight1(e,6)));${fly(6)}x.push(P(e),e.hp,decor.length,'candles '+lights.filter(l=>l.type=='candle').length)`],
['mage corpse into tomb',['mage','rook',7,[['bandit',6,8],['bandit',15,16]],[6,9],[9,16]],`e.hp=2;${fly(6)}x.push(decor.length,corpses.length,JSON.stringify(corpses.map(c=>[c.x>>4,c.y>>4])))`],
['mage blast books',['mage','rook',8,[['bandit',15,18]],[9,17],[9,18]],`{let f=0;blast(5*16+8,13*16).then(()=>f=1);for(let i=0;i<900&&!f;i++){hold=0;fightStep(.05);fx(.05);for(let k=0;k<6;k++)await 0}x.push(f?'':'HUNG',decor.length,'open '+open(5,14))}`],
['mage shove table stays',['mage','rook',0,[['bandit',11,13]],[11,14],[9,16]],`x.push(decor.length,slide(e,0,-1,9).hit)`],
['mage off',['mage','rook',8,[['bandit',5,13]],[5,12],[9,18]],`SHOW.wreck=0;x.push('flies '+!!flight1(e,6));${fly(6)}x.push(P(e),e.hp,decor.length)`]];
