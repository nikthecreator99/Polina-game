import {Outing,height,grams,species} from './outings.js';
import {sound,unlock,quiet,toggle,preferences} from './audio.js';
import {destinations,hyp} from './village.js';
import {saveWalk,restoreWalk} from './progress.js';
import {Run,clamp} from './world.js';
import {renderer} from './render.js';

const $=id=>document.getElementById(id);
const canvas=$('view');
const gl=canvas.getContext('webgl',{alpha:true,antialias:true,stencil:true});
let {run,yaw,dolly}=restoreWalk()||{run:new Run(),yaw:0,dolly:1};
let draw, paused=false,last=0,stickId=null,heading=null,manualUntil=0,nextSave=0;
run.sound=sound;
const fingers=new Map();
function save(){saveWalk(run,yaw,dolly);}
window.addEventListener('pagehide',save);
const keys=new Set(), stick={x:0,z:0};
const touch=matchMedia('(pointer:coarse)').matches || navigator.maxTouchPoints>0;
const help=touch?'Веди джойстик слева. Справа — прыжок и камень. Двумя пальцами меняй масштаб.':'Беги на WASD или стрелках. Пробел — прыжок, X — камень. F — действие, M — маршруты. Мышью вращай камеру, колёсиком меняй масштаб.';

let activity=null,pointer=null,keyboard=false;
function settings(){
  for(const key of ['sfx','music']){
    label(key,(key==='sfx'?'Звуки':'Музыка')+(preferences[key]?' · вкл':' · выкл'));
    $(key).setAttribute('aria-pressed',String(preferences[key]));
    $(key).onclick=()=>{toggle(key);settings();};
  }
}
settings();
for(const type of ['pointerdown','keydown','touchend','click'])window.addEventListener(type,e=>{
  unlock();
  if(type==='click'&&e.target.closest('button,a'))sound('click');
},{capture:true,passive:true});
function begin(item){
  resetInput();
  run.player.vx=run.player.vz=0;
  const v=run.village;
  activity=new Outing(item,v.wires,sound);
  keyboard=false;
  v.destination=activity.fishing?'pond':'yard';
  $('controls').hidden=$('guide').hidden=$('hud').hidden=true;
  $('outing').hidden=false;
  label('out-title',activity.fishing?'Рыбалка':'За медяхой');
  activityHud();
}
function leave(){
  if(!activity)return;
  const a=activity;
  activity=null;pointer=null;resetInput();
  $('controls').hidden=$('hud').hidden=false;
  $('outing').hidden=true;
  if(a.stage==='win'){
    if(a.fishing)run.say(a.fish.name+' · '+grams(a.weight));
    else run.say(run.village.wires===4?'Все четыре мотка собраны. Беги в приёмку!':'Моток в сумке! Стрелка ведёт к следующему.');
    run.burst(run.player,'coin');
    if(!a.fishing)turnToGoal();
  }else run.until=0;
  save();hud();
}
$('hold').onclick=pause;
$('finish').onclick=$('leave').onclick=leave;
$('again').onclick=()=>{if(activity?.done)begin(activity.item);};
function activityHud(){
  const a=activity,v=run.village,fish=a.fishing,stage=a.stage;
  const reel=stage==='reel',aim=stage==='aim',dig=aim&&!fish;
  $('out-bottom').hidden=$('prompt').hidden=a.done;
  $('result').hidden=!a.done;
  if(a.done){
    const won=stage==='win';
    if(won&&!a.paid){v.award(a,run);save();}
    label('catch',won?fish?a.fish.name+' · '+grams(a.weight):'Медь · '+v.wires+' из 4':fish?'Уплыла!':'Кабель застрял');
    const extra=fish?(a.record?'Личный рекорд!':'В улове уже '+v.catchCount):(v.wires===4?'Пора в приёмку':'Моток в сумке');
    label('prize',won?[extra,a.bonus].filter(Boolean).join(' · '):a.reason);
    $('again').hidden=won&&!fish;
    label('again',won?'Ещё заброс':'Ещё раз');
    label('finish',won&&!fish&&v.wires===4?'К приёмке':'К Полине');
    return;
  }
  const text=dig&&!touch?'Нажимай на бугорки вдоль провода':a.hint;
  label('prompt',dig && a.time<a.flashUntil?a.message:text);
  $('prompt').classList.toggle('alert',stage==='bite'||(reel&&(a.tension>.76||a.tension<.18)));
  $('play-action').hidden=dig;
  if($('play-action').disabled!==(stage==='cast'))$('play-action').disabled=stage==='cast';
  const action={aim:'Забросить',cast:'Заброс…',wait:'Подсечь',bite:'Подсечь!',reel:a.held?'Тянем…':'Зажми и тяни',pull:'Тянуть!'};
  label('play-action',action[stage]);
  const count=fish?reel?'До берега · '+Math.ceil((1-a.progress)*12)+' м':aim?'Сила заброса':stage==='bite'?'Клюёт!':'Следи за поплавком':
    (dig?'Провод · '+a.found+' из '+a.path.length:'Рывки · '+a.progress+' из 3')+'　Попытки · '+a.strikes;
  label('counter',count);
  $('gauge').hidden=!(reel||stage==='pull'||aim&&fish);
  $('haul').hidden=!reel;
  $('haul').value=a.progress;
  const center=reel?.5:a.center,radius=reel?.26:a.radius;
  $('zone').style.left=(center-radius)*100+'%';
  $('zone').style.width=radius*200+'%';
  $('needle').style.left=(reel?a.tension:a.meter)*100+'%';
}
function inputActivity(e){
  if(!active()||!activity||activity.done||pointer!==null||e.button!==0)return;
  e.preventDefault();
  const a=activity;
  if(a.stage==='aim'&&!a.fishing){
    const r=canvas.getBoundingClientRect(),h=height(r.width/r.height);
    keyboard=false;
    a.aim((e.clientX-r.left-r.width/2)*2*h/r.height,((.5-(e.clientY-r.top)/r.height)*2*h-.09)/.88);
  }else if(e.currentTarget===$('play-action')){
    if(a.stage==='reel'||a.stage==='bite'){
      pointer=e.pointerId;
      e.currentTarget.setPointerCapture(pointer);
    }
    a.press();
  }
  activityHud();
}
$('play-action').onpointerdown=inputActivity;
$('play-action').onpointerup=$('play-action').onpointercancel=$('play-action').onlostpointercapture=e=>{
  if(pointer===e.pointerId){
    pointer=null;
    if(activity)activity.held=false;
  }
};
function keyActivity(e){
  const a=activity;
  if(e.code==='Tab')return;
  if(e.code==='Space'||e.code.startsWith('Arrow'))e.preventDefault();
  if(e.repeat)return;
  if(e.code==='KeyB')return leave();
  if(a.done){if(e.code==='Space')leave();return;}
  const shifts={ArrowLeft:-1,ArrowRight:1,ArrowDown:6,ArrowUp:-6,KeyW:-6,KeyA:-1,KeyS:6,KeyD:1};
  if(e.code in shifts){
    keyboard=true;
    a.cursor=clamp(a.cursor+shifts[e.code],0,17);
  }
  if(['Space','KeyF'].includes(e.code))a.press();
  activityHud();
}
$('album').onclick=()=>{
  const v=run.village;
  if($('choices').classList.contains('album')){paused=false;routes();return;}
  $('choices').className='album';$('choices').replaceChildren();
  document.querySelector('#routes h1').textContent='Мой улов';
  label('album','Маршруты');
  label('diary','Личные рекорды · '+Object.keys(v.records).length+' из '+species.length+' видов');
  for(const fish of species){
    const row=document.createElement('div'),weight=document.createElement('span');
    const best=v.records[fish.mesh];
    weight.textContent=best?grams(best):'—';
    if(!best)row.className='empty';
    row.append(fish.name,weight);$('choices').append(row);
  }
};

let renderScale=1, slowFrames=0;
function resize() {
  const dpr=renderScale*Math.min(devicePixelRatio||1,1.65,Math.sqrt(1800000/(innerWidth*innerHeight)));
  canvas.width=Math.round(innerWidth*dpr);
  canvas.height=Math.round(innerHeight*dpr);
}
function resetInput() {
  keys.clear();pointer=null;if(activity)activity.held=false;
  stick.x=stick.z=0;
  stickId=heading=null;fingers.clear();
  $('stick').firstElementChild.style.transform='';
  run.jumpTimer=0;
}
function gamePanel() {
  resetInput();paused=true;save();quiet(true);
  $('audio-prefs').hidden=false;
  if(run.status!=='playing')sound(run.status==='won'?'win':'lost');
  const won=run.status==='won', lost=run.status==='lost';
  $('title').textContent=won?'Успели к поезду!':lost?'Попробуем ещё?':'Пауза';
  $('summary').textContent=won?'Кристина встретила Полину у вокзала! Можно остаться в Зелёном и выбрать ещё маршрут. Монеты — '+run.score+' из '+run.coins.length+'.':lost?'Жизни закончились. Гусей можно прогнать камнем или прыжком сверху.':help+' Нажми на стрелку вверху, чтобы выбрать маршрут.';
  if(activity)$('summary').textContent=activity.fishing?'После всплеска подсекай. Зажми кнопку, чтобы тянуть, и отпускай при рывках. Чем тяжелее рыба, тем сильнее она сопротивляется.':'Веди раскопки вдоль провода. Затем трижды потяни в зелёной зоне. Без ошибок получишь три камня.';
  $('resume').hidden=lost;
  $('resume').textContent=won?'Гулять дальше':'Продолжить';
  $('restart').hidden=false;
  document.querySelector('.paper a').hidden=false;
  $('panel').hidden=false;
}
function pause() {
  if(!draw||run.status!=='playing'||paused) return;
  paused=true;
  gamePanel();
}
function resume() {
  if(run.status==='lost')return;
  if(run.status==='won')run.status='playing';
  quiet(false);$('routes').hidden=true;
  paused=false;
  last=performance.now();
  $('panel').hidden=true;
}
$('pause').onclick=pause;
$('resume').onclick=resume;
$('restart').onclick=()=>{
  if(run.status!=='lost' && !confirm('Начать прогулку заново? Сбросятся только задания и находки в 3D.'))return;
  leave();run=new Run(sound);yaw=nextSave=manualUntil=0;dolly=1;save();resume();
};
const pictures={station:'obj/train-head.png',home:'polina/front-sundress.webp',wood:'forest/porcini.webp',yard:'yard/cable.webp',scale:'yard/scale.webp',shop:'yard/chocolate.webp',pond:'adventure/pike.webp',dog:'obj/sign.png'};
const tips={station:'Кристина ждёт у вокзала. Иди по монеткам!',home:'Подойди к крыльцу, чтобы переодеться или пожарить грибы.',wood:'Собери шесть грибов и возвращайся домой.',yard:'Ищи медь под жёлтыми стрелками. Подойди и нажми «Копать».',scale:'Сдай четыре мотка меди за 24 ₽.',shop:'В лавке шоколадка стоит 23 ₽.',pond:'У мостков нажми «Рыбачить». Каждая третья рыба даёт жизнь.',dog:'Осторожно, во дворе собаки! Перепрыгни их.'};
function turnToGoal(){
  const p=run.player,q=run.village.waypoint(p,run.boards);
  yaw=Math.atan2(q.x-p.x,q.z-p.z);heading=null;
}
function routes(){
  if(!active())return;
  paused=true;resetInput();save();
  document.querySelector('#routes h1').textContent='Куда идём?';
  label('album','Мой улов');$('choices').className='';
  const v=run.village;
  label('diary','Грибы '+v.count+'/6 · Медь '+v.wires+'/4 · '+v.money+' ₽ · Улов '+v.catchCount);
  $('choices').replaceChildren();
  const done={station:v.visited,home:v.supper,wood:v.count===6,yard:v.wires===4,scale:v.money>0,shop:v.chocolate,pond:v.catchCount>0};
  for(const [key,dest] of Object.entries(destinations)){
    const button=document.createElement('button'),img=document.createElement('img');
    img.src='../img/'+pictures[key];img.alt='';
    button.append(img,dest.name+(done[key]?' ✓':''));
    button.setAttribute('aria-current',String(key===v.goal));
    button.onclick=()=>{
      v.destination=key;
      turnToGoal();
      run.say(tips[v.goal],3.8);save();resume();
    };
    $('choices').append(button);
  }
  $('routes').hidden=false;
}
$('route').onclick=routes;
$('close').onclick=resume;
function interact(){
  if(!active()||activity||!run.player.ground||!run.village.verb(run))return;
  const item=run.village.nearby(run.player);
  if(item==='pond'||item?.type==='copper')return begin(item);
  run.village.act(run);save();hud();
}
$('act').onclick=interact;
window.onresize=()=>{resize();frame.repaint=true;};
window.addEventListener('blur',pause);
document.addEventListener('visibilitychange',()=>{if(document.hidden)pause();});
const active=()=>draw && !paused && run.status==='playing';
window.addEventListener('keydown',e=>{
  if(draw && e.code==='Escape' && !e.repeat) {if(paused)resume();else pause();return;}
  if(!active()) return;
  if(activity)return keyActivity(e);
  if(['Space','ArrowUp','ArrowDown','ArrowLeft','ArrowRight'].includes(e.code)) e.preventDefault();
  keys.add(e.code);
  if(e.repeat)return;
  if(e.code==='Space')run.jumpTimer=.17;
  if(e.code==='KeyX'||e.code==='KeyJ')run.shoot();
  if(e.code==='KeyR')turnToGoal();
  if(e.code==='KeyF')interact();
  if(e.code==='KeyM')routes();
});
window.addEventListener('keyup',e=>{keys.delete(e.code);if(activity&&['Space','KeyF'].includes(e.code))activity.held=false;});
const pad=$('stick');
function moveStick(e) {
  if(e.pointerId!==stickId)return;
  const r=pad.getBoundingClientRect(),radius=r.width/2;
  const x=e.clientX-r.left-radius,z=r.top+radius-e.clientY;
  const len=Math.max(radius*.62,Math.hypot(x,z));
  stick.x=x/len;stick.z=z/len;
  pad.firstElementChild.style.transform='translate('+stick.x*radius*.56+'px,'+-stick.z*radius*.56+'px)';
}
pad.onpointerdown=e=>{
  if(!active()||stickId!==null)return;
  stickId=e.pointerId;pad.setPointerCapture(stickId);moveStick(e);
};
pad.onpointermove=moveStick;
pad.onlostpointercapture=pad.onpointerup=pad.onpointercancel=e=>{
  if(stickId!==e.pointerId)return;
  stickId=null;stick.x=stick.z=0;
  pad.firstElementChild.style.transform='';
};
function orbit(delta){
  yaw+=delta;
  heading=null;
  manualUntil=run.time+1.2;
}
function span() {
  const [a,b]=fingers.values();
  return Math.max(5,Math.hypot(a.x-b.x,a.y-b.y));
}
canvas.onpointerdown=e=>{
  if(activity)return inputActivity(e);
  if(!active()||fingers.size>=2)return;
  fingers.set(e.pointerId,{x:e.clientX,y:e.clientY});
  canvas.setPointerCapture(e.pointerId);
};
canvas.onpointermove=e=>{
  const point=fingers.get(e.pointerId);
  if(!point)return;
  const old=fingers.size===2?span():0;
  if(!old)orbit((point.x-e.clientX)*4.6/innerWidth);
  point.x=e.clientX;point.y=e.clientY;
  if(old)dolly=clamp(dolly*old/span(),.75,1.5);
};
canvas.onpointerup=canvas.onpointercancel=canvas.onlostpointercapture=e=>fingers.delete(e.pointerId);
canvas.onwheel=e=>{if(active()&&!activity){e.preventDefault();dolly=clamp(dolly+e.deltaY*.001,.75,1.5);}};
$('jump').onpointerdown=e=>{e.preventDefault();if(active())run.jumpTimer=.17;};
$('throw').onpointerdown=e=>{e.preventDefault();if(active())run.shoot();};
document.oncontextmenu=e=>e.preventDefault();

function controls(dt) {
  const down=(a,b)=>Number(keys.has(a)||keys.has(b));
  const rotation=down('KeyE','PageDown')-down('KeyQ','PageUp');
  if(rotation)orbit(rotation*dt*2.5);
  const x=stick.x+down('KeyD','ArrowRight')-down('KeyA','ArrowLeft');
  const z=stick.z+down('KeyW','ArrowUp')-down('KeyS','ArrowDown');
  // Keep the movement frame stable while following a sustained turn.
  if(Math.hypot(x,z)<.12){heading=null;return {x:0,z:0};}
  const angle=Math.atan2(x,z);
  if(heading===null)heading={base:yaw,angle,since:run.time};
  if(Math.abs(Math.atan2(Math.sin(angle-heading.angle),Math.cos(angle-heading.angle)))>.35){
    heading={base:yaw,angle,since:run.time};
  }
  const dir=heading.base+angle;
  if(!fingers.size && run.time>Math.max(manualUntil,heading.since+.46) && Math.abs(angle)>.18){
    const delta=dir-yaw;
    yaw+=Math.atan2(Math.sin(delta),Math.cos(delta))*Math.min(.22,dt*2.8);
  }
  const strength=Math.min(1,Math.hypot(x,z));
  return {x:strength*Math.sin(dir),z:strength*Math.cos(dir)};
}
function label(id,text) {
  if($(id).textContent!==String(text))$(id).textContent=text;
}
function hud() {
  const p=run.player;
  label('health',run.lives);
  label('ammo',run.ammo);
  label('coins',run.score);
  const v=run.village, target=v.target(p), q=v.waypoint(p,run.boards);
  const angle=Math.atan2(q.x-p.x,q.z-p.z)-yaw;
  $('arrow').style.transform='rotate('+angle+'rad)';
  label('distance',destinations[v.goal].name+' · '+Math.ceil(hyp(target,p))+' м');
  const action=p.ground?v.verb(run):'';
  $('act').hidden=!action;
  label('act',action+(action&&!touch?' · F':''));
  let hint='';
  if(run.time<run.until)hint=run.notice;
  else if(run.time<5 && Math.hypot(p.x,p.z)<2)hint='Нажми на стрелку вверху, чтобы выбрать маршрут';
  else if(!action && p.z>3 && p.z<8 && Math.abs(p.x)<4 && run.boxes[0].alive)hint='Разбей ящик камнем или перепрыгни';
  else if(!action && p.z>17 && p.z<23 && Math.abs(p.x)<4)hint='Мостки рушатся! Беги без остановки';
  else if(p.z>60 && p.z<64 && Math.abs(p.x)<6)hint='Впереди две переправы подряд';
  else if(action && v.nearby(p)==='pond')hint='Рыбалка · Каждая третья рыба даёт жизнь';
  else if(action==='Копать')hint='Без ошибок получишь ещё три камня';
  else if(v.goal==='wood')hint='Грибы · '+v.count+' из 6';
  else if(v.goal==='yard')hint='Медь · '+v.wires+' из 4';
  label('guide',hint);
  $('guide').hidden=!hint;
}
function frame(now) {
  // Lower only the 3D resolution on slower devices. Keep the HUD at native size.
  if(active() && now-last>38) slowFrames+=now-last>130?4:1;
  else slowFrames=Math.max(0,slowFrames-1);
  if(slowFrames>=8 && renderScale>.55) {
    renderScale=Math.max(.55,renderScale*.8);
    slowFrames=0;
    resize();
  }
  let dt=clamp((now-last)/1000,0,.12);
  last=now;
  if(active()) {
    if(activity){
      if(activity.done)activity.displayTime+=dt;
      else {
        while(dt>0){const step=Math.min(1/120,dt);activity.update(step);dt-=step;}
        activityHud();
      }
    }else{
      const movement=controls(dt);
      while(dt>0) {
        const step=Math.min(1/120,dt);
        run.step(step,movement);
        dt-=step;
      }
      hud();
      if(run.status!=='playing'){frame.repaint=true;gamePanel();}
      else if(run.time>nextSave){nextSave=run.time+5;save();}
    }
  }
  if(draw && (!paused || frame.repaint)) {
    draw(run,yaw,canvas.width,canvas.height,dolly,activity,keyboard);
    frame.repaint=false;
  }
  requestAnimationFrame(frame);
}
function failure(error) {
  console.error(error);
  draw=null;
  $('panel').hidden=false;
  $('title').textContent='Не удалось открыть Зелёный';
  $('summary').textContent=gl?'Проверь интернет и загрузи деревню ещё раз.':'Для 3D нужен браузер с поддержкой WebGL.';
  $('resume').hidden=true;
  $('restart').hidden=false;
  $('restart').textContent='Обновить';
  $('restart').onclick=()=>location.reload();
  document.querySelector('.paper a').hidden=false;
}
async function start() {
  if(!gl) throw Error('WebGL unavailable');
  resize();
  const response=await fetch('./village.bin');
  if(!response.ok)throw Error('Mesh library: '+response.status);
  draw=renderer(gl,await response.arrayBuffer());
  resume();
  frame(performance.now());
}
canvas.addEventListener('webglcontextlost',e=>{e.preventDefault();pause();});
canvas.addEventListener('webglcontextrestored',()=>location.reload());
if('serviceWorker' in navigator)navigator.serviceWorker.register('../sw.js').catch(()=>{});
start().catch(failure);
