const assert = require('node:assert/strict');
const fs = require('node:fs');
const vm = require('node:vm');
const source = fs.readFileSync(__dirname + '/source.html','utf8').match(/<script data-hunt-engine>([\s\S]*?)<\/script>/)[1];
vm.runInThisContext(source);
const random = seed => () => { seed=(Math.imul(seed,1664525)+1013904223)>>>0;return seed/4294967296; };
let frames=0, curves=0, chains=0;
for(const toy of ['mouse','fish','bug']) for(const pace of ['burst','gentle']) for(const pattern of ['hunt','continuous']) for(const reduced of [false,true]) for(let seed=1;seed<=10;seed++) {
  const engine = new CatHuntEngine({toy,pace,pattern,reduced,random:random(seed)});
  let old={x:engine.x,y:engine.y}, phase=engine.phase, change=engine.change;
  for(let time=0;time<90000;time+=16) {
    engine.update(16); frames++;
    assert.ok(Number.isFinite(engine.x)&&Number.isFinite(engine.y));
    assert.ok(engine.x>=.09&&engine.x<=.91&&engine.y>=.15&&engine.y<=.85,JSON.stringify({toy,pace,pattern,reduced,seed,time,x:engine.x,y:engine.y}));
    assert.ok(Math.hypot(engine.x-old.x,engine.y-old.y)<.065,'Motion remains continuous at turns and hiding transitions');
    if(engine.change!==change) { if(engine.curve)curves++;if(phase==='dash'&&engine.phase==='dash')chains++;phase=engine.phase;change=engine.change; }
    old={x:engine.x,y:engine.y};
  }
  while(!engine.canCatch())engine.update(100);
  assert.equal(engine.catch(true),true);
  const captured={x:engine.x,y:engine.y};
  for(let i=0;i<100;i++)engine.update(100);
  assert.equal(engine.phase,'caught');assert.equal(engine.x,captured.x);assert.equal(engine.y,captured.y);
  assert.equal(engine.catch(true),false,'Multiple paws do not catch twice');
  engine.release();for(let i=0;i<50;i++)engine.update(100);
  assert.notEqual(engine.phase,'caught','Releasing the last paw resumes movement');
}
assert.ok(curves>100);assert.ok(chains>100,'The quick hunt contains connected direction changes');
function distance(pace) {
  let total=0;
  for(let seed=1;seed<=10;seed++) {
    const e=new CatHuntEngine({pace,pattern:'continuous',random:random(seed)});
    for(let i=0;i<60000;i+=16){const x=e.x,y=e.y;e.update(16);total+=Math.hypot(e.x-x,e.y-y);}
  }
  return total;
}
assert.ok(distance('burst')>distance('gentle')*1.7,'The quick mode travels substantially farther in equal time');
const e=new CatHuntEngine({pattern:'continuous',random:random(42)}),turns=[];
for(let i=0;i<90;i++) { const dx=e.to.x-e.from.x,dy=e.to.y-e.from.y;turns.push(Math.atan2(dy,dx));e.update(e.duration-e.time);while(e.time>0)e.update(100); }
assert.ok(new Set(turns.map(a=>Math.round(a*5))).size>12,'Directions vary beyond left/right sweeps');
assert.ok(turns.some((a,i)=>i&&Math.sign(Math.cos(a))===Math.sign(Math.cos(turns[i-1]))),'Turning does not alternate left/right mechanically');
console.log(`PASS: ${frames.toLocaleString()} motion frames across all toys, speeds, modes, and reduced motion; bounds, continuity, capture/release, curved paths, rapid turns, and speed contrast.`);
