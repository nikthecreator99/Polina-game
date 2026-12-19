import {clamp} from './config.js';

// Species from Kenozersky National Park. Weights and rarity are gameplay parameters.
export const species=[
  ['Ёрш','ruff',18,120,10],['Уклейка','bleak',12,75,9],
  ['Ряпушка','vendace',35,160,7],['Плотва','roach',70,530,14],
  ['Окунь','perch',90,1240,15],['Золотой карась','crucian',160,1500,8],
  ['Сиг','whitefish',300,2350,6],['Лещ','bream',390,3100,9],
  ['Язь','ide',490,2700,6],['Налим','burbot',550,4600,5],
  ['Судак','zander',710,5200,4],['Щука','jack',870,8400,7]
].map(([name,mesh,min,max,odds])=>({name,mesh,min,max,odds}));
export function rollCatch(rng=Math.random){
  let ticket=rng()*species.reduce((sum,s)=>sum+s.odds,0);
  const fish=species.find(s=>(ticket-=s.odds)<0)||species[0];
  const weight=fish.min+Math.round((fish.max-fish.min)*rng()**1.65);
  const difficulty=Math.log1p(weight/350)/Math.log1p(8400/350);
  return {fish,weight,difficulty};
}
export const grams=n=>n<1000?n+' г':Math.floor(n/1000)+' кг'+(n%1000?' '+n%1000+' г':'');
const random=n=>Math.floor(Math.random()*n);
export const cell=i=>({x:(i%6-2.5)*1.16,z:(1-Math.floor(i/6))*1.27});
export const height=aspect=>Math.max(3.15,4.25/aspect);
// One non-intersecting wire. Its exposed tip points to the next mound.
function layCable(level){
  const path=[];
  let row=random(3);
  const turns=[0,1,2,3,4];
  for(let i=0;i<level+2;i++){
    turns.push(turns.splice(random(turns.length-i),1)[0]);
  }
  for(let col=0;col<6;col++){
    path.push(col+row*6);
    if(turns.slice(3-level).includes(col)){
      row+=row===0?1:row===2?-1:random(2)*2-1;
      path.push(col+row*6);
    }
  }
  return path;
}
export class Outing {
  constructor(item,level,sound){
    this.item=item;
    this.sound=sound;
    this.fishing=item==='pond';
    this.level=Math.min(3,level);
    this.time=0;
    this.displayTime=0;
    this.stage='aim';
    this.held=false;
    this.age=0;
    this.flashUntil=0;
    this.center=.34+Math.random()*.32;
    this.meter=.5;
    this.progress=0;
    this.strikes=3;this.radius=.13;
    this.path=this.fishing?[]:layCable(this.level);
    this.found=1;
    this.missed=new Set();
    this.cursor=this.path[1]??0;
    this.lastHit=-1;
    this.hitTime=-1;
    this.sound(this.fishing?'water':'dig');
  }
  set(stage,sound){
    this.stage=stage;this.age=0;this.held=false;this.flashUntil=0;
    if(sound)this.sound(sound);
  }
  get done(){return this.stage==='win'||this.stage==='lost';}
  flash(text,duration=1){this.message=text;this.flashUntil=this.time+duration;}
  miss(reason){
    this.sound('miss');
    if(--this.strikes<=0){this.reason=reason;this.set('lost','lost');}
    else this.flash(reason);
  }
  aim(x,z){
    if(this.stage!=='aim')return;
    if(this.fishing){
      // Aim affects waiting time only. Neither position nor timing selects a species.
      this.accurate=Math.abs(this.meter-this.center)<=this.radius;
      this.hook={x:(this.meter-.5)*4.4,z:.3};
      this.delay=(this.accurate?1.49:2.52)+Math.random()*1.25;
      Object.assign(this,rollCatch());
      this.set('cast','cast');
      return;
    }
    const col=Math.round(x/1.16+2.5),row=Math.round(1-z/1.27);
    if(col<0||col>5||row<0||row>2)return;
    const index=row*6+col;
    if(this.path.slice(0,this.found).includes(index)||this.missed.has(index))return;
    this.cursor=index;
    this.lastHit=index;this.hitTime=this.time;
    this.sound('dig');
    if(this.path[this.found]!==index){
      // Do not permanently clear a section that will be needed later.
      if(!this.path.includes(index))this.missed.add(index);
      this.miss('Пусто! Смотри, куда тянется провод');
      return;
    }
    this.sound('metal');
    this.flashUntil=0;
    this.found++;
    if(this.found===this.path.length){
      this.set('pull','ready');
      this.center=.62;this.radius=.17-this.level*.016;this.meter=0;
    }
  }
  press(){
    if(this.done)return;
    if(this.stage==='pull'){
      if(Math.abs(this.meter-this.center)<=this.radius){
        this.progress++;
        this.sound('pull');
        if(this.progress>=3){this.set('win','win');return;}
        this.center=this.center>.5?.23+Math.random()*.13:.66+Math.random()*.12;
        this.flash('Есть! Ещё '+(3-this.progress),.42);
      }else this.miss('Мимо! Дождись зелёной полосы');
    }else if(this.stage==='wait'){
      this.reason='Рано! Дождись, когда поплавок нырнёт';
      this.set('lost','miss');
    }else if(this.stage==='bite'){
      this.set('reel','hook');
      this.held=true;this.tension=.36;this.stress=0;this.tick=0;
    }else if(this.stage==='reel')this.held=true;
    else if(this.stage==='aim'){
      const p=this.fishing?{x:0,z:0}:cell(this.cursor);
      this.aim(p.x,p.z);
    }
  }
  update(dt){
    if(this.done)return;
    this.time+=dt;this.age+=dt;
    if(this.stage==='aim' && this.fishing){
      this.meter=.5+.5*Math.sin(this.age*2.58);
    }else if(this.stage==='pull'){
      this.meter=.5-.5*Math.cos(this.age*(2.77+.25*this.level));
    }else if(this.stage==='cast' && this.age>=.54){
      this.set('wait','water');
    }else if(this.stage==='wait'){
      if(this.age>=this.delay)this.set('bite','bite');
      else if((this.age-dt)<.86 && this.age>=.86)this.sound('bubble');
    }else if(this.stage==='bite' && this.age>1.55-this.difficulty*.76){
      this.reason='Рыбка сорвалась! Подсекай сразу после всплеска';
      this.set('lost','miss');
    }else if(this.stage==='reel'){
      const phase=this.age%(2.84-this.difficulty*1.11);
      this.rush=phase>1.98-this.difficulty*1.08;
      const force=this.rush?.20+.24*this.difficulty:.02;
      this.tension=clamp(this.tension+dt*(force+(this.held?.32+.29*this.difficulty:-.63)),0,1);
      if(this.held && this.age>=this.tick){
        this.sound('reel');this.tick=this.age+.12;
      }
      this.stress=clamp(this.stress+dt*(this.tension>=.985||this.tension<=.015?1:-2),0,.34);
      this.progress=clamp(this.progress+dt*(this.held?(this.rush?.21:.53)/(1+this.difficulty*1.11):-.014-this.difficulty*.009),0,1);
      if(this.stress>=.34){
        this.reason=this.tension>.5?'Леска лопнула! На рывке отпускай кнопку':'Леска провисла! Подтягивай чаще';
        this.set('lost','miss');
      }else if(this.progress>=1){
        this.set('win','win');
      }
    }
  }
  get hint(){
    if(this.stage==='lost')return this.reason;
    if(this.time<this.flashUntil)return this.message;
    switch(this.stage){
      case 'aim':return this.fishing?'Забрось в зелёной зоне, чтобы быстрее клюнуло':'Копай соседний бугорок по ходу провода';
      case 'pull':return 'Тяни, когда метка в зелёной полосе';
      case 'cast':return 'Забрасываем…';
      case 'wait':return this.accurate && this.age<.82?'Точный заброс!':'Жди, пока поплавок уйдёт под воду';
      case 'bite':return 'Клюёт! Подсекай!';
      case 'reel':
        if(this.tension>.72)return 'Отпусти! Леска натянута';
        if(this.tension<.28)return 'Зажми кнопку, чтобы подтянуть';
        return this.rush?'Рывок! Отпусти кнопку':'Тяни и отпускай, держи метку в зелёном';
    }
    return '';
  }
}
