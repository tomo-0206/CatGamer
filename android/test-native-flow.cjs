// Exercise the shipped controller, including the asynchronous Android unpin handshake.
const assert=require('node:assert/strict'),fs=require('node:fs'),vm=require('node:vm');
class Element {
 constructor(){this.hidden=false;this.listeners={};this.nodes={};this.dataset={};this.disabled=false;const c=new Set();this.classList={add:n=>c.add(n),remove:n=>c.delete(n),contains:n=>c.has(n),toggle:(n,on)=>on?c.add(n):c.delete(n)};this.style={setProperty(){},removeProperty(){}};}
 addEventListener(n,fn,options){(this.listeners[n] ||= []).push({fn,capture:options===true});}
 emit(n,props={}){let stopped=false;for(const{fn}of[...(this.listeners[n]||[])].sort((a,b)=>Number(b.capture)-Number(a.capture))){if(stopped)break;fn({preventDefault(){},stopImmediatePropagation(){stopped=true;},currentTarget:this,...props});}}
 click(){if(!this.disabled)this.emit('click');}append(...n){(this.children ||= []).push(...n);}prepend(n){(this.children ||= []).unshift(n);}setAttribute(){}focus(){}setPointerCapture(){}querySelector(s){return this.nodes[s] ||= new Element();}
}
function fixture(){
 const document=new Element();document.body=new Element();document.createElement=()=>new Element();const root=new Element();document.getElementById=()=>root;const window=new Element();
 const state={running:false,paused:false,ended:false,settings:false};
 const host={mode:0,trial:false,releasing:false,pinRequests:0,cancels:0,pinChanges:[],exits:0,unlockCalls:[],calls:[]};
 let now=0,id=0;const frames=new Map(),timers=new Map();
 const notify=action=>window.emit('catgamer:state',{detail:{...state,action}});
 const app={state:()=>({...state}),pause(){if(state.running&&!state.paused){state.paused=true;notify('pause');}},resume(){state.paused=false;notify('resume');},closeSettings(){state.settings=false;},dismissNotice(){state.notice=false;}};
 window.CatGamerApp=app;
 window.CatGamerNative={stateChanged:(...a)=>host.calls.push(a),canPlay:()=>!host.releasing&&(host.mode!==0||host.trial),requestPlay(){host.pinRequests++;},cancelPlayRequest(){host.cancels++;},setPinned(enable){host.pinChanges.push(enable);},clearTrial(){host.trial=false;},chooseTrial(){if(window.CatGamerAndroid.isLocked()||host.releasing)return false;host.trial=host.mode===0;return true;},unlockSession(request){host.releasing=true;host.trial=false;host.unlockCalls.push(request);},exitApp(){host.exits++;}};
 const start=root.querySelector('[data-start]'),resume=root.querySelector('[data-resume]');
 start.addEventListener('click',()=>{state.running=true;state.paused=false;state.ended=false;notify('start');});resume.addEventListener('click',()=>app.resume());
 const context={document,window,performance:{now:()=>now},setTimeout:fn=>{timers.set(++id,fn);return id;},clearTimeout:n=>timers.delete(n),requestAnimationFrame:fn=>{frames.set(++id,fn);return id;},cancelAnimationFrame:n=>frames.delete(n)};
 vm.createContext(context);for(const name of ['../game/owner-lock.js','native.js'])vm.runInContext(fs.readFileSync(__dirname+'/'+name,'utf8'),context);
 const [lock,rest,protection,badge]=document.body.children,native=window.CatGamerAndroid;
 const [notice,retry]=root.querySelector('.cg-pause-card').children;
 const advance=ms=>{now+=ms;const jobs=[...frames.values()];frames.clear();jobs.forEach(fn=>fn(now));};
 const down=(p=1)=>{const e={pointerId:p,clientX:20,clientY:20};document.emit('pointerdown',e);lock.emit('pointerdown',e);};const up=(p=1)=>document.emit('pointerup',{pointerId:p});
 const mode=m=>{host.mode=m;if(m)host.trial=false;native.pinState(m);};
 const complete=(success=true,m=0,request=host.unlockCalls.at(-1))=>{host.mode=m;host.releasing=false;native.pinState(m);native.ownerUnlocked(request,success,m);};
 const hold=()=>{down();advance(1000);up();};
 const play=(m=2)=>{const b=state.running?resume:start;b.click();if(!state.running||state.paused){mode(m);native.allowPlay();protection.querySelector('[data-pin-retry]').click();}assert.equal(state.running,true);assert.equal(state.paused,false);assert.equal(native.isLocked(),true);};
 return {document,root,state,host,native,lock,rest,protection,badge,notice,retry,start,resume,notify,advance,down,up,mode,complete,hold,play,timers};
}
{
 const f=fixture();assert.equal(f.document.body.children.length,4);assert.deepEqual(f.host.calls.at(-1),[false,false]);
 f.root.querySelector('[data-native-options]').children[0].click();assert.deepEqual(f.host.pinChanges,[true]);
 f.play();f.down();f.advance(999);f.up();f.advance(2000);assert.equal(f.host.unlockCalls.length,0);
 f.down();f.document.emit('pointerdown',{pointerId:2});f.advance(1000);f.up(1);f.up(2);assert.equal(f.host.unlockCalls.length,0);
 f.down();f.document.emit('pointermove',{pointerId:1,clientX:80,clientY:20});f.advance(1000);f.up();assert.equal(f.lock.classList.contains('holding'),false);assert.equal(f.host.unlockCalls.length,0);
 f.down();f.document.emit('pointercancel',{pointerId:1});f.advance(1000);assert.equal(f.host.unlockCalls.length,0);
 f.down();f.lock.emit('lostpointercapture');f.advance(1000);f.up();assert.equal(f.host.unlockCalls.length,0);
 f.lock.emit('click',{detail:0});f.native.back();assert.equal(f.host.unlockCalls.length,0);assert.equal(f.host.exits,0);
}
{
 const f=fixture();f.play();f.hold();assert.equal(f.host.unlockCalls.length,1);assert.equal(f.state.paused,true);
 assert.equal(f.native.isLocked(),true,'Pause controls wait for Android unpin result');assert.equal(f.resume.disabled,true);assert.deepEqual(f.host.calls.at(-1),[false,false],'Owner unlock restores the native normal-navigation state');
 f.resume.emit('click');assert.equal(f.state.paused,true);const count=f.host.unlockCalls.length;f.hold();assert.equal(f.host.unlockCalls.length,count,'Repeated holds do not duplicate an unpin request');
 f.native.ownerUnlocked(f.host.unlockCalls[0]+10,true,0);assert.equal(f.native.isLocked(),true,'Stale unpin replies are ignored');
 f.complete();assert.equal(f.native.isLocked(),false);assert.equal(f.host.mode,0);assert.equal(f.resume.disabled,false);assert.equal(f.notice.hidden,true);
 const before=f.host.pinRequests;f.resume.click();assert.equal(f.state.paused,true);assert.equal(f.host.pinRequests,before+1,'Resume requests a new temporary pin');
 f.mode(2);f.native.allowPlay();f.protection.querySelector('[data-pin-retry]').click();assert.equal(f.state.paused,false);assert.deepEqual(f.host.calls.at(-1),[true,true]);
}
{
 const f=fixture();f.play();f.hold();const first=f.host.unlockCalls[0];f.complete(false,2);
 assert.equal(f.native.isLocked(),false);assert.equal(f.notice.hidden,false);assert.equal(f.retry.hidden,false);assert.equal(f.host.mode,2,'An unpin failure is not displayed as success');
 f.retry.click();assert.equal(f.host.unlockCalls.length,2);assert.equal(f.resume.disabled,true);
 f.native.ownerUnlocked(first,true,0);assert.equal(f.resume.disabled,true,'An earlier success cannot complete a retry');
 f.complete();assert.equal(f.notice.hidden,true);assert.equal(f.retry.hidden,true);assert.equal(f.host.mode,0);
}
{
 const f=fixture();f.play();f.down();f.advance(900);f.native.suspend();f.advance(2000);f.up();assert.equal(f.host.unlockCalls.length,0,'Background entry does not authorize unpin');assert.equal(f.native.isLocked(),true);assert.equal(f.state.paused,true);assert.deepEqual(f.host.calls.at(-1),[true,false]);
 f.hold();f.complete();f.play();f.mode(0);assert.equal(f.state.paused,true);assert.equal(f.native.isLocked(),true);f.hold();f.complete();
}
{
 const f=fixture();f.play();f.lock.emit('keydown',{key:'Enter'});f.advance(999);f.lock.emit('keyup',{key:'Enter'});f.advance(2000);assert.equal(f.host.unlockCalls.length,0);
 f.lock.emit('keydown',{key:'Enter'});f.lock.emit('blur');f.advance(2000);assert.equal(f.host.unlockCalls.length,0);
 f.lock.emit('keydown',{key:' '});f.advance(1000);f.lock.emit('keyup',{key:' '});assert.equal(f.host.unlockCalls.length,1);f.complete();
}
{
 const f=fixture();f.start.click();assert.equal(f.state.running,false);f.native.allowPlay();assert.equal(f.state.running,false);f.protection.querySelector('[data-pin-retry]').click();assert.equal(f.state.running,false,'Stale pin callbacks cannot start play');
 f.mode(2);f.native.back();assert.equal(f.protection.hidden,true);assert.equal(f.host.cancels,1);assert.equal(f.host.unlockCalls.length,1,'Cancelling setup also releases a pin acquired before play');f.complete();assert.equal(f.host.mode,0);assert.equal(f.state.running,false);
}
{
 const f=fixture();f.start.click();f.protection.querySelector('[data-pin-trial]').click();assert.equal(f.badge.hidden,false);assert.equal(f.state.paused,false);
 f.hold();f.complete();assert.equal(f.host.trial,false);assert.equal(f.badge.hidden,true);f.resume.click();assert.equal(f.state.paused,true,'Unlock ends the current lock/trial permission');
 f.mode(1);f.native.allowPlay();f.protection.querySelector('[data-pin-retry]').click();assert.match(f.root.querySelector('[data-native-options]').children[2].textContent,/专用锁定/);
 f.state.running=false;f.state.ended=true;f.notify('finish');assert.equal(f.host.unlockCalls.length,1,'Auto finish stays fixed until owner unlock');f.hold();f.complete();f.native.back();assert.equal(f.host.exits,1);
}
{
 const f=fixture();f.play();f.hold();f.host.releasing=false;for(const [id,fn] of [...f.timers]){f.timers.delete(id);fn();}
 assert.equal(f.native.isLocked(),false,'A missing native reply leaves an accessible paused state');assert.equal(f.notice.hidden,false);assert.equal(f.retry.hidden,false);assert.equal(f.state.paused,true);
}
{
 const f=fixture();f.state.notice=true;f.start.click();assert.equal(f.host.pinRequests,0,'First-use notice blocks the native pin prompt');assert.equal(f.state.running,false);f.native.back();assert.equal(f.state.notice,false,'Android back delegates to the notice instead of starting play');
}
console.log('PASS: one-second unlock, native unpin handshake, retry/timeout paths, re-pin, setup cleanup, touch/keyboard cancellation, background pause, trial, auto-finish, and first-use notice guard.');
