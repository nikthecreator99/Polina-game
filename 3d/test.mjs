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

import {race,record,bestTime,clock} from './story.js';
import {Controller} from './gamepad.js';
for(const broken of [false,true]){
  const course=race(undefined,3);
  assert.equal(course.village.dress,3);
  if(broken)course.boards.forEach(b=>b.age=1);
  const jumps=[5,11,16,...(broken?[21.25,26]:[]),33,38,43,48,53,57,62,66.9,...(broken?[74.8,79.5]:[]),87,93,99,103];
  const shots=[14,46.5,83,96];
  for(let i=0;i<3000&&course.status==='playing';i++){
    const p=course.player;
    if(p.z>=shots[0]){course.shoot();shots.shift();}
    if(p.ground&&p.z>=jumps[0]){course.jumpTimer=.16;jumps.shift();}
    course.step(dt,{x:0,z:1});
    assert.equal(p.x,0);
  }
  assert.equal(course.status,'won');
  assert.equal(course.lives,5);
  assert.equal(course.checkpoint,85);
  assert(course.boards.some(b=>b.age>.9));
  assert(course.boards.every(b=>b.age>.9||(!broken&&b.age===-1)));
}
const fall=race();
fall.player.z=60;
for(let i=0;i<200&&fall.lives===5;i++)fall.step(dt,{x:0,z:1});
assert.equal(fall.player.z,60);
assert.equal(fall.player.x,0);
assert.equal(fall.lives,4);
assert(record(21.5));assert(!record(22));assert(record(20));
assert.equal(bestTime(),20);
assert.equal(clock(59.999),'1:00,00');
assert.deepEqual(restoreWalk().run.village.records,{});

const controller=new Controller();
const pad={index:1,axes:[.04,-1,.1,0],buttons:Array.from({length:17},()=>({pressed:false}))};
const sample=ms=>controller.read([null,pad],ms);
assert.equal(sample(0).move,'Up');
assert.equal(sample(20).x,0);
pad.buttons[0].pressed=true;
assert(sample(40).pressed[0]);
assert(!sample(60).pressed[0]);
pad.buttons[0].pressed=false;
assert(sample(90).released[0]);
pad.axes[1]=0;
pad.buttons[15].pressed=true;
assert.equal(sample(100).move,'Right');
assert.equal(sample(160).move,'');
assert.equal(sample(500).move,'Right');
assert(controller.read([],550).lost);
assert(!controller.read([],600).lost);
console.log('Story, broken crossings, checkpoints, record, controller and disconnect OK');
