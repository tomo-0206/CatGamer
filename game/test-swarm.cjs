const assert=require('node:assert/strict'),fs=require('node:fs'),vm=require('node:vm');
vm.runInThisContext(fs.readFileSync(__dirname+'/source.html','utf8').match(/<script data-hunt-engine>([\s\S]*?)<\/script>/)[1]);
const random=seed=>()=>{seed=(Math.imul(seed,1664525)+1013904223)>>>0;return seed/4294967296;};
for(const count of [1,2,3,4,5])for(const size of [1,2,3])for(const toy of ['mouse','fish','bug'])for(const pattern of ['hunt','continuous']){
 const swarm=new CatHuntSwarm({count,size,toy,pattern,random:random(count*10+size)});
 assert.equal(swarm.items.length,count);
 for(let t=0;t<30000;t+=16){swarm.update(16);for(const e of swarm.items){assert.ok(e.x>=.09&&e.x<=.91&&e.y>=.15&&e.y<=.85);assert.ok(Number.isFinite(e.x)&&Number.isFinite(e.y));}}
 for(const dimensions of [[360,320],[800,1280],[1280,800]])assert.ok(swarm.scale(...dimensions)>0&&swarm.radius(...dimensions)>=28);
}
const swarm=new CatHuntSwarm({count:3,pattern:'continuous'});
// Isolate prey positions to verify that multiple paws hold independent prey.
swarm.items.forEach((e,i)=>{e.x=.2+i*.3;e.y=.5;e.coverAmount=0;e.alpha=1;e.enter('watch',100000);});
assert.deepEqual(swarm.press(200,400,1000,800,11),{index:0,fresh:true});
assert.deepEqual(swarm.press(205,400,1000,800,12),{index:0,fresh:false});
assert.equal(swarm.catches,1);assert.equal(swarm.press(200,400,1000,800,11),null,'Duplicate pointer does not catch twice');
assert.deepEqual(swarm.press(500,400,1000,800,21),{index:1,fresh:true});assert.equal(swarm.catches,2);
swarm.releasePointer(11);assert.equal(swarm.items[0].held,true,'Another paw still holds prey zero');
swarm.releasePointer(12);assert.equal(swarm.items[0].held,false);assert.equal(swarm.items[1].held,true,'Releasing one prey never releases a different prey');
swarm.update(100);assert.equal(swarm.items[1].phase,'caught');
swarm.releaseAll();assert.equal(swarm.contacts.size,0);assert.ok(swarm.items.every(e=>!e.held));
assert.equal(swarm.press(-100,-100,1000,800,50),null,'Blank taps have no catch feedback');
assert.equal(swarm.catchIndex(2),true);assert.equal(swarm.catchIndex(2),false);assert.equal(swarm.catchIndex(99),false);
assert.ok(new CatHuntSwarm({size:1}).scale(1000,700)<new CatHuntSwarm({size:2}).scale(1000,700));
assert.ok(new CatHuntSwarm({size:2}).radius(1000,700)<new CatHuntSwarm({size:3}).radius(1000,700));
const old=CatGamerOptions.normalize({toy:'fish',size:3,duration:2});assert.equal(old.count,1);assert.equal(old.haptics,1);assert.equal(old.size,3);
const invalid=CatGamerOptions.normalize({count:Infinity,size:0,haptics:9,duration:999});assert.equal(invalid.count,1);assert.equal(invalid.size,2);assert.equal(invalid.haptics,1);assert.equal(invalid.duration,2);
assert.deepEqual(CatGamerOptions.durations,[.5,1,2,3,5,10,15,20,30]);for(const duration of CatGamerOptions.durations){assert.equal(CatGamerOptions.normalize({duration}).duration,duration);assert.equal(CatGamerOptions.longSession(duration),duration>3);}
console.log('PASS: all prey counts/sizes/toys/modes, multi-paw ownership, independent release, blank/repeated taps, size-scaled hit area, saved-setting migration, and long-duration options.');
