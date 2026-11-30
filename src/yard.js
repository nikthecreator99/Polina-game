import { Game } from './game.js';
import { input } from './input.js';
import { IMG } from './assets.js';

const T = 48, GROUND = 10 * T, PRICE = 23;
const finds = [
  [6, 'Медная трубка', 6, 1], [12, 'Ложка с дыркой', 1, 1],
  [17, 'Медный провод', 5, 1], [23, 'Тяжелая железяка', 1, 2],
  [32, 'Целый моток меди!', 10, 1], [39, 'Латунный краник', 4, 1],
  [43, 'Старая подкова', 2, 1],
];
// Медный моток длиннее обычного провода и выходит из земли медленнее.
function pullDuration(site) { return site.value === 10 ? 1.8 : 1.45; }
const GREEN_FROM = 0.58, GREEN_TO = 0.79;
const scaleX = 48 * T, shopX = 56 * T;
function oval(c,x,y,a,b,color) {
  c.fillStyle=color; c.beginPath(); c.ellipse(x,y,a,b,0,0,Math.PI*2); c.fill();
}
const artKeys = ['pipe','spoon','cable','iron','spool','tap','shoe'];
function sprite(c,key,x,bottom,width) {
  const img=IMG['yard_'+key];
  if (!img) return;
  const height=width*img.height/img.width;
  c.drawImage(img,x-width/2,bottom-height,width,height);
}
export class Yard extends Game {
  constructor(def,events){
    super(def,events);
    this.sites=finds.map(([col,name,value,size])=>({x:(col+.5)*T,y:col===32?12*T:GROUND,name,value,size,dug:false,taken:false}));
    this.cash=0;this.bucket=[];this.pull=0;this.working=null;this.prompt='';
    this.digAt = -Infinity;
    this.refresh();
  }
  get used(){return this.bucket.reduce((n,f)=>n+f.size,0)}
  refresh(){
    this.events.yardHud(this.used,this.cash,this.prompt,this.lives);
  }
  throwShot(){
    const {site,scale,shop}=this.nearby();
    if(site){
      if(this.used+site.size>3){this.events.message('Ведро заполнено. Приёмка справа →');return}
      if(!site.dug){
        if(this.time-this.digAt<.32)return;
        this.digAt=this.time;this.player.facing=site.x>=this.player.x+this.player.w/2?1:-1;
        site.cuts=(site.cuts||0)+1;site.dug=site.cuts>=(site.value>=5?2:1);
        this.puff(site.x,site.y,8);
        if(!site.dug)this.popup(site.x,site.y-55,'Ещё раз лопатой!');
        return;
      }
      this.working=site;this.pull=0;
    }else if(scale && this.bucket.length){
      const mixed=this.bucket.some(f=>f.value>=5) && this.bucket.some(f=>f.value<5);
      const pay=(mixed?4:0)+this.bucket.reduce((n,f)=>n+f.value,0);
      this.cash+=pay;this.bucket=[];this.saleAt=this.time;
      this.popup(scaleX,GROUND-70,'+'+pay+' ₽'+(mixed?' · комплект!':''));this.events.message(this.cash>=PRICE?'Хватает на шоколадку! Магазин справа →':'Ещё '+(PRICE-this.cash)+' ₽ до шоколадки');
    }else if(shop){
      if(this.cash>=PRICE)this.events.choose();
      else this.events.message('Шоколадка стоит 23 ₽. Не хватает '+(PRICE-this.cash)+' ₽');
    }
  }
  buy(name){
    if(this.cash<PRICE || this.state!=='play')return;
    this.cash-=PRICE;this.state='done';this.events.treat(name);
  }
  hurt(dir){
    if(this.shieldUntil>this.time)return;
    this.lives--;if(this.lives<=0){this.gameOver();return}
    const p=this.player;
    this.working=null;this.pull=0;
    p.invuln=2;p.vx=dir*310;p.vy=-390;this.shake=.18;
    const dropped=this.bucket.pop();
    if(dropped){
      dropped.taken=false;dropped.loose=false;dropped.x=p.x+p.w/2;
      dropped.y=this.groundBelow(dropped.x/T,(p.y+p.h-2)/T);
      this.events.message('Гусь опрокинул ведро! Подбери находку рядом.');
    }else this.events.message('Гусь щиплется! Перепрыгни его.');
  }
  nearby(){
    const p=this.player,x=p.x+p.w/2,y=p.y+p.h;
    return {site:this.sites.find(f=>!f.taken&&Math.abs(f.x-x)<60&&Math.abs(f.y-y)<42),
      scale:Math.abs(x-scaleX)<80,shop:Math.abs(x-shopX)<80};
  }
  update(dt){
    super.update(dt);
    const {site,scale,shop}=this.nearby();
    if (site !== this.working) this.working = null;
    if (this.working) {
      const copper = site.value >= 5;
      const progress = this.pull / pullDuration(site);
      const released = !input.actionHeld;
      if ((copper && released && progress >= GREEN_FROM && progress <= GREEN_TO) ||
          (!copper && !released && this.pull >= .72)) {
        if(site.value===10 && !site.loose){
          site.loose=true;this.working=null;this.pull=0;
          this.popup(site.x,site.y-55,'Моток поддался! Ещё рывок');
          return;
        }
        site.taken=true;this.reveal={site,at:this.time};this.bucket.push(site);this.popup(site.x,site.y-55,site.name);
        this.puff(site.x,site.y,10);this.player.land=.2;this.player.fallV=1;this.working=null;
      } else if (released || (copper && progress >= 1)) {
        if (copper) this.events.message(progress < GREEN_FROM ? 'Рановато! Отпусти на зелёной полосе' : 'Соскользнула! Попробуй ещё раз');
        this.working=null;
      } else {
        this.pull+=dt;
        this.player.throwAnim=.11;
      }
    }
    const label=site&&!site.taken?(this.used+site.size>3?'Ведро полно':site.dug?(this.working ? (site.value>=5 && this.pull/pullDuration(site)>=GREEN_FROM && this.pull/pullDuration(site)<=GREEN_TO ? 'Отпусти!' : 'Тянем…') : 'Тянуть'):'Копать'):scale?'Сдать':shop?'Купить':'Искать';
    this.prompt=label;this.refresh();
  }
  drawYard(c){
    c.save(); c.lineCap='round';
    sprite(c,'shed',5*T,GROUND+4,198);
    sprite(c,'sand',12*T,GROUND+4,154);
    sprite(c,'shed',39*T,GROUND+3,172);
    sprite(c,'scale',scaleX,GROUND+3,218);
    sprite(c,'shop',shopX,GROUND+4,234);
    for (const [i,s] of this.sites.entries()) {
      oval(c,s.x,s.y-1,s.dug?19:14,s.dug?5:3,s.dug?'#695038':'#a58254');
      if (s.taken) continue;
      const lift=this.working===s?Math.min(30,this.pull*30):0;
      c.save();c.beginPath();c.rect(s.x-35,s.y-72,70,71);c.clip();
      sprite(c,artKeys[i],s.x,s.y+(s.dug?13:22)-lift,46);
      c.restore();
      if (IMG.digMarker && !s.dug) {
        const bob = 4 * Math.sin(this.time * 3 + i);
        c.drawImage(IMG.digMarker, s.x - 13, s.y - 76 + bob, 26, 39);
      }
    }
    if (this.reveal && this.time-this.reveal.at<1.15){
      const {site,at}=this.reveal;
      sprite(c,artKeys[this.sites.indexOf(site)],site.x,site.y-35-18*(this.time-at),52);
    }
    if (this.working && this.working.value >= 5) {
      const width=88, x=this.working.x-width/2, y=this.working.y-85;
      const progress=Math.min(1,this.pull/pullDuration(this.working));
      c.fillStyle='#fff1c5'; c.fillRect(x-2,y-2,width+4,14);
      c.fillStyle='#79573f'; c.fillRect(x,y,width,10);
      c.fillStyle='#80bc54'; c.fillRect(x+width*GREEN_FROM,y,width*(GREEN_TO-GREEN_FROM),10);
      c.fillStyle='#fff'; c.fillRect(x+width*progress-2,y-3,4,16);
    }
    const p=this.player;
    const swing=Math.max(0,1-(this.time-this.digAt)/.35);
    c.save();c.translate(p.x+p.w/2+p.facing*10,p.y+p.h*.57);c.scale(p.facing,1);
    c.rotate(-.35-.9*Math.sin(swing*Math.PI));sprite(c,'shovel',0,24,13);c.restore();
    sprite(c,'bucket',p.x+(p.facing>0?-4:p.w+5),p.y+p.h-2,25);
    c.restore();
  }
  tourCamera(seconds){
    const max=Math.max(0,this.level.w*T-this.viewW);
    const center=x=>Math.max(0,Math.min(max,x-this.viewW/2));
    const ease=t=>{t=Math.min(1,Math.max(0,t));return t*t*(3-2*t)};
    const start=center(shopX), middle=center(scaleX), home=this.cameraTarget().x;
    this.cam.x=seconds<2.5 ? start+(middle-start)*ease((seconds-.85)/.85)
      : middle+(home-middle)*ease((seconds-2.5)/2.25);
  }
}
