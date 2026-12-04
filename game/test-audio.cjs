const assert=require('node:assert/strict'),fs=require('node:fs'),vm=require('node:vm');
vm.runInThisContext(fs.readFileSync(__dirname+'/source.html','utf8').match(/<script data-hunt-engine>([\s\S]*?)<\/script>/)[1]);
class Param {
 constructor(){this.value=0;this.events=[];}
 setValueAtTime(value,at){assert.ok(Number.isFinite(value)&&Number.isFinite(at));this.events.push({kind:'set',value,at});}
 linearRampToValueAtTime(value,at){assert.ok(value>=0&&Number.isFinite(at));this.events.push({kind:'linear',value,at});}
 exponentialRampToValueAtTime(value,at){assert.ok(value>0&&Number.isFinite(at));this.events.push({kind:'exponential',value,at});}
}
class Node {
 constructor(kind){this.kind=kind;this.gain=new Param();this.frequency=new Param();this.Q={value:0};this.starts=[];this.stops=[];this.disconnected=false;}
 connect(node){this.target=node;return node;}disconnect(){this.disconnected=true;}start(t){this.starts.push(t);}stop(t){this.stops.push(t);}
}
class Context {
 constructor(){this.state='running';this.currentTime=10;this.sampleRate=8000;this.destination={};this.nodes=[];}
 node(kind){const n=new Node(kind);this.nodes.push(n);return n;}
 createGain(){return this.node('gain');}createOscillator(){return this.node('tone');}createBufferSource(){return this.node('noise');}createBiquadFilter(){return this.node('filter');}
 createBuffer(channels,length){assert.equal(channels,1);const data=new Float32Array(length);return{getChannelData:()=>data};}
}
for(const toy of ['mouse','fish','bug']){
 const c=new Context(),bank=new CatGamerAudio(c,()=>.5);assert.equal(bank.sources.size,0,'Constructing the bank never starts audio');
 assert.equal(bank.playPrey(toy),true);assert.ok(bank.sources.size>=2&&bank.sources.size<=3);
 c.currentTime+=.1;const before=c.nodes.length;assert.equal(bank.playPrey(toy),false);assert.equal(c.nodes.length,before,'Ambient calls cannot stack rapidly');
 const previous=[...bank.sources.keys()];assert.equal(bank.playCatch('feather'),true);assert.ok(previous.every(node=>node.disconnected),'Capture sound replaces the prey call');
 assert.equal(bank.playCatch('bell'),false,'Rapid repeated captures do not layer sounds');
 c.currentTime+=.4;assert.equal(bank.playCatch('bell'),true);assert.equal(bank.sources.size,3);
 assert.equal(bank.playPrey(toy),false,'Capture feedback gets a quiet gap before another call');
 bank.stopAll();assert.equal(bank.sources.size,0);assert.equal(bank.groups.size,0);
 for(const node of c.nodes)for(const event of node.gain.events)if(event.kind==='linear')assert.ok(event.value<=.15,'Envelope peaks stay restrained');
 c.state='suspended';const count=c.nodes.length;assert.equal(bank.playPrey(toy),false);assert.equal(bank.playCatch(),false);assert.equal(c.nodes.length,count,'Suspended audio remains silent');
}
for(const sample of [0,.5,.999999,1]){
 const c=new Context(),bank=new CatGamerAudio(c,()=>sample);assert.equal(bank.playCatch('random'),true);assert.ok(bank.sources.size===2||bank.sources.size===3);
 const active=[...bank.sources.keys()];active.forEach(node=>node.onended());assert.equal(bank.sources.size,0);assert.equal(bank.groups.size,0,'Completed audio releases its nodes and bus');
 for(const toy of ['mouse','fish','bug']){const gap=bank.nextDelay(toy);assert.ok(gap>=3000&&gap<=8000);}
}
assert.equal(CatGamerOptions.normalize({sound:'rustle'}).sound,'rustle','Old sound preference values migrate');
assert.equal(CatGamerOptions.normalize({catchSound:'invalid'}).catchSound,'random');
assert.equal(CatGamerOptions.normalize({catchSound:'bell'}).catchSound,'bell');
console.log('PASS: species-specific calls, capture variants, randomized gaps, restrained envelopes, no autoplay, capture/ambient cooldowns, stopping/cleanup, and saved sound preferences.');
