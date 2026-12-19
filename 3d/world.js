import {finish,path,channels,bridgeX,blocks,fences,flags,clamp} from './config.js';
import {makeGuide} from './guide.js';
import {Village,buildVillage,hyp} from './village.js';
export * from './config.js';

export function makeWorld() {
  const items = [], walls = [], coins = [], boards = [];
  let seed = 4801;
  const random = () => (seed = seed * 16807 % 2147483647) / 2147483647;
  function add(name,x,z,scale=1,yaw=0,y=0) { items.push({name,x,y,z,scale,yaw}); }
  function wall(x,z,dx,dz,h) { walls.push({x,z,dx,dz,h}); }
  for (let z=-9;z<115;z+=2) {
    if (channels.some(([a,b])=>z+1>a && z-1<b)) continue;
    for (const side of [-1,1]) {
      const x = path(z);
      if (z<101) add('fence',side*24,z);
      if(random()<.66) add('flowers',x+side*(2.8+random()*1.3),z, .64+random()*.55);
      if(random()<.52) add('bush',side*(9.6+random()),z,.85+random()*.5);
      if (random()<.57) add('spruce',side*(25+random()*8),z,1+random(),random()*6);
      add('spruce',side*(27+random()*8),z,1.2+random()*1.8,random()*6);
    }
  }
  for (const [side,z] of [[-1,6],[1,13],[-1,18],[1,36],[-1,44],[1,54],[-1,59],[1,89],[-1,98]]) {
    const x=side*8.84;
    add(z%3===0?'house':'cabin',x,z,1,side*1.31);
    wall(x,z,2.98,3.2,5);
    for(let i=-1;i<=1;i++) {
      add('bush',x+1.4*i,z-3.41,.72+random()*.5);
      add('flowers',x+1.4*i,z-4.06);
    }
  }
  for(const [x,z] of [[-4.9,1],[6,5],[7.3,20],[-6,33],[5,45],[-7,51],[5,61],[-5,72],[7,74],[-6,85],[6,98],[-9,104],[7,105]]) {
    add('birch',x,z,.9+random()*.45,random()*6);
    wall(x,z,.16,.16,6);
    add('flowers',x+.48,z-.38);
  }
  for(const [z,side] of fences) {
    const x=path(z)+side*1.6;
    for(let i=-1;i<=1;i++) add('fence',x+2*i,z,1,Math.PI/2);
    wall(x,z,3,.1,1.02);
  }
  for(const [i,[a,b]] of channels.entries()) {
    const x=bridgeX(i);
    add('bank',0,a);add('bank',0,b);
    // Permanent stepping stones let a second attempt cross after the boards fall.
    for(let z=a+.58;z<b;z+=1.33) {
      add('rock',x+2.28,z,1.56,0,-.42);
      wall(x+2.28,z,.64,.55,.24);
    }
    for(let z=a+.25;z<b;z+=.5) boards.push({x,z,age:-1});
    for(const side of [-1,1]) {
      for(const z of [a-.2,b+.2]) add('post',x+side*1.58,z);
      for(let k=0;k<13;k++) {
        const rx=x+side*(2.5+random()*11);
        add('rock',rx,random()<.5?a-.14:b+.15,.55+random()*.78,random()*6);
      }
    }
  }
  for(const z of flags) add('flag',path(z)-2.35,z);
  for(let z=3;z<finish;z+=2.55) {
    const i=channels.findIndex(([a,b])=>z>a-1 && z<b+1);
    const x=i<0?path(z):bridgeX(i);
    const high=blocks.some(([bz])=>Math.abs(bz-z)<1.4)||fences.some(([fz])=>Math.abs(fz-z)<1.45);
    coins.push({x,z,y:high?1.91:.8,collected:false});
  }
  for(let x=-30;x<=30;x+=6) add('rail',x,finish+10);
  add('station',path(finish),finish+3.7,1.28);
  for(let i=-10;i<=10;i++) add('spruce',i*2.6,128+random()*7,1.1+random());
  buildVillage(add,wall,random);
  return {items,walls,coins,boards};
}

export class Run {
  constructor(sound=()=>{},course=null) {
    this.sound=sound;this.foot=0;
    if(course)Object.assign(this,course);
    else{
      this.checkpoints=flags;
      Object.assign(this, makeWorld());
      this.village=new Village();
      this.village.guide=makeGuide(this.walls);
      this.boxes=blocks.map(([z,d])=>({x:path(z)+d,z,alive:true}));
      this.geese=[19.5,39,49,59,85,99].map((z,i)=>({x:path(z)+(i%2?1.4:-1.5),z,home:z,alive:true,yaw:Math.PI}));
    }
    this.player={x:0,y:0,z:0,vx:0,vy:0,vz:0,yaw:0,ground:true};
    this.time=0;
    this.progress=0;
    this.score=0;
    this.lives=5;
    this.ammo=10;
    this.checkpoint=0;
    this.immune=0;
    this.cooldown=0;
    this.jumpTimer=0;
    this.grace=.1;
    this.shots=[];
    this.sparks=[];
    this.status='playing';
    this.notice='';
    this.until=0;
    this.stride=0;
  }
  say(message,seconds=2) {
    this.notice=message;
    this.until=this.time+seconds;
  }
  burst({x,z,y=0},color) {
    for(let i=0;i<9;i++) {
      const a=i*2.4;
      this.sparks.push({x,z,y:y+.28,dx:Math.cos(a)*2,dz:Math.sin(a)*2,dy:1.5+i*.34,life:.54,color});
    }
  }
  damage(fall) {
    const p=this.player;
    if(!fall && this.immune>0) return;
    this.sound(fall?'water':'hurt');
    if(--this.lives<=0) { this.status='lost';return; }
    if(fall) {
      Object.assign(p,{x:this.story?0:path(this.checkpoint),z:this.checkpoint,y:0,vx:0,vy:0,vz:0,ground:true,yaw:0});
      this.say(this.story?'Прыгай на островок посередине, затем на берег.':'У мостков есть камни. Ещё один мост у края посёлка.');
    } else {
      p.vy=4;
      p.ground=false;
      this.say('Гусь щиплется! Прыгни ему на спину');
    }
    this.immune=2;
  }
  shoot() {
    if(this.cooldown>0 || this.status!=='playing') return;
    if(!this.ammo) { this.sound('miss'); this.say('Камни кончились. Перепрыгивай!');return; }
    const p=this.player;
    this.ammo--;this.sound('throw');
    this.cooldown=.32;
    let distance=11, dir=p.yaw, dy=.7;
    for(const obj of [...this.geese,...this.boxes]) {
      const d=hyp(obj,p);
      const angle=Math.atan2(obj.x-p.x,obj.z-p.z);
      if(!obj.alive || d>=distance || Math.cos(angle-p.yaw)<.76)continue;
      distance=d;dir=angle;
      const flight=Math.max(.05,d/15);
      dy=(.64-p.y-.93)/flight+2.5*flight;
    }
    p.yaw=dir;
    this.shots.push({x:p.x,z:p.z,y:p.y+.93,dx:Math.sin(dir)*15,dz:Math.cos(dir)*15,dy,life:.95});
  }
  step(dt,input) {
    if(this.status!=='playing') return;
    const p=this.player;
    if(Math.floor((this.time+dt)/13)>Math.floor(this.time/13))this.sound('bird');
    this.time+=dt;
    this.cooldown-=dt;
    this.immune-=dt;
    this.jumpTimer-=dt;
    this.grace=p.ground ? .1 : this.grace-dt;
    if(this.jumpTimer>0 && this.grace>0) {
      this.sound('jump');p.vy=8.45;
      p.ground=false;
      this.grace=this.jumpTimer=0;
    }
    const len=Math.max(1,Math.hypot(input.x,input.z));
    const accel=p.ground?17:7;
    p.vx+=(input.x/len*6.3-p.vx)*accel*dt;
    p.vz+=(input.z/len*6.3-p.vz)*accel*dt;
    if(Math.hypot(input.x,input.z)>.12) {
      const angle=Math.atan2(input.x,input.z)-p.yaw;
      p.yaw+=Math.atan2(Math.sin(angle),Math.cos(angle))*Math.min(1,dt*21);
    }
    const oldY=p.y;
    p.vy-=21*dt;
    p.y+=p.vy*dt;
    p.x=clamp(p.x+p.vx*dt,-23.5,23.5);
    p.z=clamp(p.z+p.vz*dt,this.story?0:-5,finish+.25);
    const river=channels.find(([a,b])=>p.z>a && p.z<b);
    const crossing=Math.abs(p.x-17)<1.62 || (Math.abs(p.x-6)<1.62 && p.z<=25 && p.z>22);
    let ground=river&&!crossing?-4:0;
    for(const plank of this.boards) {
      if(plank.age>=0) plank.age+=dt;
      if(plank.age>=.39 || Math.abs(plank.x-p.x)>1.7 || Math.abs(plank.z-p.z)>.33) continue;
      ground=0;
      if(p.y<=.02 && p.vy<=0 && plank.age<0) plank.age=0;
    }
    function contact(x,z,dx,dz,h) {
      const rx=p.x-x,rz=p.z-z;
      const a=dx+.21-Math.abs(rx),b=dz+.21-Math.abs(rz);
      if(a<=0||b<=0) return;
      if(oldY>=h-.035 || (h<=.25 && oldY>=0)) ground=Math.max(ground,h);
      else if(a<b) {p.x+=Math.sign(rx||1)*a;p.vx=0;}
      else {p.z+=Math.sign(rz||1)*b;p.vz=0;}
    }
    for(const w of this.walls) contact(w.x,w.z,w.dx,w.dz,w.h);
    for(const box of this.boxes) if(box.alive) contact(box.x,box.z,.45,.45,.9);
    if(oldY<-.18 && (!river || ground>=0)) {this.damage(true);return;}
    if(!p.ground && p.y<=ground && p.vy< -3)this.sound('land');
    p.ground=p.y<=ground && p.vy<=0;
    if(p.ground) {p.y=ground;p.vy=0;this.stride+=Math.hypot(p.vx,p.vz)*dt*2.45;}
    if(this.stride>this.foot){
      this.foot=this.stride+3.14;
      this.sound(river?'plank':'step');
    }
    if(p.y<-.88) {this.damage(true);return;}
    this.progress=Math.max(p.z,this.progress);
    for(const z of this.checkpoints){
      if(Math.abs(p.z-z)>=.25 || (this.story?z<=this.checkpoint:z===this.checkpoint))continue;
      this.checkpoint=z;
      this.sound('save');
      if(this.story)this.burst({x:-1.4,z,y:1.55},'coin');
      else this.say('Здесь можно продолжить забег');
    }
    for(const coin of this.coins) {
      if(!coin.collected && Math.hypot(p.x-coin.x,p.z-coin.z)<.75 && Math.abs(coin.y-p.y-.81)<1.18) {
        coin.collected=true;this.sound('coin');this.score++;this.burst(coin,'coin');
      }
    }
    for(const shot of this.shots) {
      shot.x+=shot.dx*dt;shot.z+=shot.dz*dt;shot.dy-=5*dt;shot.y+=shot.dy*dt;shot.life-=dt;
      if(shot.y<=0 || this.walls.some(w=>shot.y<w.h && Math.abs(shot.x-w.x)<w.dx && Math.abs(shot.z-w.z)<w.dz)){
        this.sound('stone');shot.life=0;continue;
      }
      for(const target of [...this.boxes,...this.geese]) {
        if(!target.alive||shot.y>1.23||Math.hypot(shot.x-target.x,shot.z-target.z)>.67) continue;
        this.sound(target.home?'goose':'crack');target.alive=false;shot.life=0;this.burst(target,'box');
        if(target===this.boxes[2] || target===this.boxes[4]) {this.sound('pick');this.ammo+=3;this.say('+3 камня');}
        if(target===this.boxes[5]) {this.sound('life');this.lives++;this.say('+1 жизнь');}
        break;
      }
    }
    this.shots=this.shots.filter(s=>s.life>0 && s.y>0);
    for(const g of this.geese) {
      if(!g.alive)continue;
      const chase=Math.abs(p.z-g.home)<3.5 && Math.abs(p.x-g.x)<5;
      if(chase && !g.alert)this.sound('goose');
      g.alert=chase;
      const goal=this.story?0:chase?p.x:path(g.home)+Math.sin(this.time*1.36+g.home)*2.2;
      const dz=(chase?(this.story?clamp(p.z,g.home-1.5,g.home+1.5):p.z):g.home)-g.z;
      const dx=goal-g.x;
      const speed=Math.min(1,dt*(chase?2.75:1.5)/Math.max(.01,Math.hypot(dx,dz)));
      g.x+=dx*speed;
      g.z+=dz*speed;
      if(Math.abs(dx)+Math.abs(dz)>.1) g.yaw=Math.atan2(dx,dz);
      if(Math.hypot(p.x-g.x,p.z-g.z)<.64 && p.y<.91) {
        if(oldY>.55 && p.vy<0) {this.sound("goose");g.alive=false;p.vy=6;this.burst(g,'coin');}
        else if(p.y<.59) this.damage(false);
      }
    }
    for(const s of this.sparks) {
      s.x+=s.dx*dt;s.z+=s.dz*dt;s.dy-=12*dt;s.y+=s.dy*dt;s.life-=dt;
    }
    this.sparks=this.sparks.filter(s=>s.life>0);
    if(this.story){
      if(this.status==='playing' && p.z>=finish)this.status='won';
      return;
    }
    this.village.update(this,dt);
    if(this.status!=='playing'||this.village.visited)return;
    if(p.z>=finish-1.65 && Math.abs(p.x-path(finish))<2.6) {
      this.village.visited=true;
      this.status='won';
    }
    else if(p.z>finish-3 && Math.abs(p.x-path(finish))>=2.6) this.say('Беги к крыльцу станции',.5);
  }
}
