import { Game } from './game.js';
import { input } from './input.js';
import { IMG } from './assets.js';

const T = 48, GROUND = 10 * T, PRICE = 15;
const finds = [
  [6, 'Медная трубка', 6, 1], [12, 'Ложка с дыркой', 1, 1],
  [17, 'Медный провод', 5, 1], [23, 'Тяжелая железяка', 1, 2],
  [32, 'Целый моток меди!', 10, 1], [39, 'Латунный краник', 4, 1],
  [43, 'Старая подкова', 2, 1],
];
const scaleX = 48 * T, shopX = 56 * T;
function oval(c,x,y,a,b,color) {
  c.fillStyle=color; c.beginPath(); c.ellipse(x,y,a,b,0,0,Math.PI*2); c.fill();
}
function timber(c,x,y,w,h) {
  c.fillStyle='#926039'; c.fillRect(x,y,w,h);
  if (IMG.planks) c.drawImage(IMG.planks,x,y-2,w,h+3);
}
function kiosk(c,x,label,shop) {
  const y=GROUND;
  for (let i=0;i<6;i++) timber(c,x-66,y-91+i*15,132,16);
  c.fillStyle='#49392e'; c.fillRect(x-51,y-82,102,50);
  c.fillStyle=shop?'#9d453a':'#487366';c.beginPath();c.moveTo(x-81,y-91);c.lineTo(x-58,y-121);c.lineTo(x+58,y-121);c.lineTo(x+81,y-91);c.fill();
  c.fillStyle='#fff2cb';c.font='bold 14px Georgia';c.textAlign='center';c.fillText(label,x,y-100);
  if(shop){
    oval(c,x+25,y-71,9,10,'#d9a47c');oval(c,x+25,y-79,10,5,'#8d6347');
    oval(c,x+25,y-53,14,9,'#668579');
    for(let i=0;i<3;i++){c.fillStyle=['#d8aa66','#9d5040','#62835e'][i];c.fillRect(x-40+i*28,y-58,21,26);}
    c.fillStyle='#fff3d5';c.fillText('15 ₽',x,y-65);
  }else{
    c.fillStyle='#aec6bb';c.fillRect(x-18,y-51,36,17);oval(c,x,y-53,24,4,'#bcc0aa');
    oval(c,x,y-43,6,6,'#f1e3bd');c.fillStyle='#734b39';c.fillRect(x,y-47,1,5);
  }
  timber(c,x-57,y-33,114,9);
}
export class Yard extends Game {
  constructor(def,events){
    super(def,events);
    this.sites=finds.map(([col,name,value,size])=>({x:(col+.5)*T,y:col===32?12*T:GROUND,name,value,size,dug:false,taken:false}));
    this.cash=0;this.bucket=[];this.pull=0;this.working=null;this.prompt='';
    this.refresh();
  }
  get used(){return this.bucket.reduce((n,f)=>n+f.size,0)}
  refresh(){
    this.events.yardHud(this.used,this.cash,this.prompt);
  }
  throwShot(){
    const {site,scale,shop}=this.nearby();
    if(site){
      if(this.used+site.size>3){this.events.message('Ведро заполнено. Приёмка справа →');return}
      if(!site.dug){site.dug=true;this.puff(site.x,site.y,8);return}
      this.working=site;this.pull=0;
    }else if(scale && this.bucket.length){
      const pay=this.bucket.reduce((n,f)=>n+f.value,0);
      this.cash+=pay;this.bucket=[];this.saleAt=this.time;
      this.popup(scaleX,GROUND-70,'+'+pay+' ₽');this.events.message(this.cash>=PRICE?'Хватает на шоколадку! Магазин справа →':'Ещё '+(PRICE-this.cash)+' ₽ до шоколадки');
    }else if(shop){
      if(this.cash>=PRICE)this.events.choose();
      else this.events.message('Шоколадка стоит 15 ₽. Не хватает '+(PRICE-this.cash)+' ₽');
    }
  }
  buy(name){
    if(this.cash<PRICE || this.state!=='play')return;
    this.cash-=PRICE;this.state='done';this.events.treat(name);
  }
  nearby(){
    const p=this.player,x=p.x+p.w/2,y=p.y+p.h;
    return {site:this.sites.find(f=>!f.taken&&Math.abs(f.x-x)<60&&Math.abs(f.y-y)<42),
      scale:Math.abs(x-scaleX)<80,shop:Math.abs(x-shopX)<80};
  }
  update(dt){
    super.update(dt);
    const {site,scale,shop}=this.nearby();
    if(this.working && (site!==this.working||!input.actionHeld)){this.working=null;this.pull=0}
    if(this.working){
      this.pull+=dt;
      this.player.throwAnim=.11;
      if(this.pull>=(site.value===10?1.35:.72)){
        site.taken=true;this.bucket.push(site);this.popup(site.x,site.y-55,site.name);
        this.puff(site.x,site.y,10);this.player.land=.2;this.player.fallV=1;this.working=null;
      }
    }
    const label=site&&!site.taken?(this.used+site.size>3?'Ведро полно':site.dug?(this.working?'Тянем…':'Тянуть'):'Копать'):scale?'Сдать':shop?'Купить':'Искать';
    this.prompt=label;this.refresh();
  }
  drawYard(c){
    c.save(); c.lineCap='round';
    for(let i=0;i<7;i++){const x=5*T+(i%4)*15+(i>3?7:0),y=GROUND-7-(i>3?13:0);oval(c,x,y,10,8,'#725039');oval(c,x-2,y,6,5,'#cea369')}
    oval(c,12*T,GROUND-4,68,12,'#dbb779');timber(c,12*T-70,GROUND-3,140,7);
    for(let i=0;i<6;i++)timber(c,39*T-64,GROUND-74+i*12,128,14);
    c.fillStyle='#6e5140';c.beginPath();c.moveTo(39*T-74,GROUND-73);c.lineTo(39*T-14,GROUND-110);c.lineTo(39*T+75,GROUND-73);c.fill();
    c.fillStyle='#574335';c.fillRect(39*T-21,GROUND-60,38,60);
    kiosk(c,scaleX,'ПРИЁМКА',false);kiosk(c,shopX,'МАГАЗИН',true);
    if(this.time-this.saleAt<.8){const f=(this.time-this.saleAt)/.8;oval(c,scaleX+25*f,GROUND-55-Math.sin(f*Math.PI)*27,5,5,'#f2c454')}
    for(const s of this.sites){
      oval(c,s.x,s.y-1,s.dug?18:13,s.dug?5:3,s.dug?'#694a32':'#ab8959');
      if(s.taken)continue;
      const lift=this.working===s?Math.min(30,this.pull*26):0;
      c.strokeStyle=s.value>=5?'#b96732':'#81857b';c.lineWidth=4;c.beginPath();c.moveTo(s.x-4,s.y-2);c.quadraticCurveTo(s.x-12,s.y-17-lift,s.x+6,s.y-9-lift);c.stroke();
      if(Math.sin(this.time*3+s.x)>.55){c.fillStyle='#ffebae';c.fillRect(s.x+5,s.y-16-lift,2,9);c.fillRect(s.x+2,s.y-13-lift,8,2)}
    }
    const p=this.player, bx=p.x+(p.facing>0?-5:p.w+4),by=p.y+p.h-15;
    const hx=p.x+p.w/2+p.facing*12, hy=p.y+p.h*.54;
    c.strokeStyle='#825a38';c.lineWidth=3;c.beginPath();c.moveTo(hx,hy);c.lineTo(hx+p.facing*13,hy+25);c.stroke();
    oval(c,hx+p.facing*14,hy+27,5,7,'#75847f');
    c.strokeStyle='#726b58';c.lineWidth=2;c.beginPath();c.arc(bx,by,8,Math.PI,2*Math.PI);c.stroke();
    c.fillStyle='#78968b';c.beginPath();c.moveTo(bx-9,by);c.lineTo(bx+9,by);c.lineTo(bx+6,by+13);c.lineTo(bx-6,by+13);c.fill();oval(c,bx,by,9,2,this.used?'#ab7749':'#52675e');
    c.restore();
  }
}
