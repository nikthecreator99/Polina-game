// Run with Node 24+ via node 3d/test.mjs.
import assert from 'node:assert/strict';
import {Outing,cell,rollCatch,grams,species} from './outings.js';
import {Run} from './world.js';
import {saveWalk,restoreWalk} from './progress.js';
const r=new Run(),v=r.village;
const dt=1/120;
function tickUntil(a,until){
  for(let i=0;i<3600;i++){if(until())return;a.update(dt);}
  assert.fail(a.stage);
}
function fish(){
  const a=new Outing('pond',0,()=>{});
  a.press();
  tickUntil(a,()=>a.stage==='bite');
  a.press();assert.equal(a.stage,'reel');
  return a;
}
function land(a){
  const start=a.time;
  tickUntil(a,()=>{
    if(a.tension>.68)a.held=false;
    if(a.tension<.29)a.held=true;
    return a.done;
  });
  assert.equal(a.stage,'win');
  return a.time-start;
}
const easy=fish(),heavy=fish();
Object.assign(easy,rollCatch(()=>0));
Object.assign(heavy,rollCatch(()=>.999999));
const times=[land(easy),land(heavy)];
console.log('controlled fights',easy.weight,heavy.weight,times);
assert(times[1]>times[0]*2);
for(const item of v.scrap){
  const a=new Outing(item,v.wires,()=>{});
  assert.equal(a.path.length,new Set(a.path).size);
  const tap=i=>{const {x,z}=cell(i);a.aim(x,z);};
  tap(a.path.at(-1));
  for(const i of a.path.slice(1))tap(i);
  assert.equal(a.stage,'pull');
  for(let i=0;i<3;i++){
    tickUntil(a,()=>Math.abs(a.center-a.meter)<.07);
    a.press();
  }
  assert.equal(a.stage,'win');v.award(a,r);v.award(a,r);
}
assert.equal(v.wires,4);assert.equal(v.goal,'scale');
const fail=new Outing(v.scrap[0],0,()=>{});
for(const i of fail.path.slice(2,5)){const {x,z}=cell(i);fail.aim(x,z);}
assert.equal(fail.stage,'lost');
const early=new Outing('pond',0,()=>{});early.press();
tickUntil(early,()=>early.stage==='wait');early.press();assert.equal(early.stage,'lost');
for(const held of [true,false]){
  const a=fish();a.held=held;a.difficulty=.9;tickUntil(a,()=>a.done);assert.equal(a.stage,'lost');
}
for(let i=0;i<120;i++){
  const a=fish();a.difficulty=i/119;
  land(a);
  v.award(a,r);v.award(a,r);
}
assert.equal(v.catchCount,120);assert.equal(r.lives,45);
assert.equal(grams(1290),'1 кг 290 г');
const all=new Set();
for(let i=0;i<100;i++)all.add(rollCatch(()=>i/100).fish.name);
assert.equal(all.size,species.length);
const storage=new Map();
globalThis.localStorage={getItem:k=>storage.get(k),setItem:(k,val)=>storage.set(k,val)};
saveWalk(r,.8,1);
assert.deepEqual(restoreWalk().run.village.records,v.records);
const [key]=storage.keys(),old=JSON.parse(storage.get(key));delete old.records;
storage.set(key,JSON.stringify(old));
assert.deepEqual(restoreWalk().run.village.records,{});
console.log('12 species, 120 catches, escapes, 4 cables, loss, rewards and existing saves OK');
