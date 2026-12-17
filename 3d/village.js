import {channels, bridgeX, finish, path} from './config.js';

export const destinations = {
  station: {name:'К Кристине', x:path(finish), z:finish-1},
  home: {name:'Дом Полины', x:-5, z:6},
  wood: {name:'За грибами', x:-15, z:11},
  yard: {name:'За медяхой', x:-15, z:45},
  scale: {name:'Приёмка', x:-11, z:50},
  shop: {name:'Магазин', x:15, z:41},
  pond: {name:'Рыбалка', x:6, z:22.75},
  dog: {name:'Во двор', x:15, z:9},
};
export const hyp = (a,b)=>Math.hypot(a.x-b.x,a.z-b.z);

export function buildVillage(add,wall,random) {
  add('well',5,8);wall(5,8,.6,.6,1.94);
  add('bike',-4.86,4,1,.76);
  // Travel from the forest east toward the railway. South is screen-right.
  add('townSign',-4.2,90,.83,-.26);
  for(const x of [-3.1,3.1]) add('tulips',path(finish)+x,107.76);
  for(let i=-4;i<=4;i++){
    add('pole',8*i,115);
    add(i%2?'house':'cabin',6.75*i,125+2*Math.sin(i*2),.79,.13*i);
  }
  for(const x of [-17,21]){
    for(const z of [85,98]) {
      add('cabin',x,z,.73,x>0?1.54:-1.54);wall(x,z,2.15,2.15,4);
      add('garden',x,z+4);
    }
  }
  add('forestSign',-3.9,12,.81,-.26);
  add('greenSign',-12,122,.99,-.31);
  add('westSign',14,88,.81,-.5);
  add('octSign',11,121,.86,.15);
  add('railSign',2.3,106,.9);
  add('line',-9,.15,1,.08);
  add('garden',-13,4,1.2);
  add('garden',17,14);
  add('line',19,6,1,1.57);
  add('cabin',16,3,.75,Math.PI);wall(16,3,2.1,2,4);
  add('house',-18,5,.81,Math.PI);wall(-18,5,2.3,2.1,4);
  add('kiosk',15,44);wall(15,44,2.15,1.52,2.5);
  add('storeSign',15,42.42,1,0,.49);
  add('desk',-11,51.35);wall(-11,51.35,1.28,.51,1.48);
  add('metalSign',-11,51.91,.86);
  add('millSign',-14,41,.97,1.48);
  add('wagon',-20,51,1,.04);wall(-20,51,2.8,1.47,2.49);
  for(let k=0;k<4;k++)add('rail',-21+k*6,51);
  for(const z of [37,40]){
    add('tank',-18,z);wall(-18,z,2.08,1.1,2.4);
    add('logs',-11.5,z-3,.89);wall(-11.5,z-3,1.35,.67,1.12);
  }
  for (const z of [10,32,48,84,101]) {
    for(const x of [-8,8])add('bike',x,z,.88,1.36);
  }
  for(let i=0;i<42;i++){
    const x=-11-random()*12,z=10+random()*11.8;
    if(Math.hypot(x+12.9,z-11)<.7 || Math.hypot(x+21.5,z-18.5)<.7 || Math.abs(z-13)<1 || Math.abs(x+17)<.9)continue;
    add(i%3?'spruce':'birch',x,z,.69+random()*.5);
    wall(x,z,.13,.13,5);
  }
  for(let i=0;i<128;i++) {
    const z=random()*110;
    if(channels.some(([a,b])=>z>a && z<b))continue;
    add('tuft',path(z)+(i%2?1:-1)*(2.6+random()*6),z,.6+random(),random()*6);
  }
  for(const [a,b] of channels) {
    for(let z=a+.25;z<b;z+=.5)add('board',17,z);
    for(const x of [15.41,18.59])for(const z of [a,b])add('post',x,z);
  }
  for (let i=0;i<5;i++)add('board',6,22.75+i*.5);
  for (const x of [4.46,7.54])add('post',x,24.61);
}

function collectables(type, positions) {
  return positions.map(([x,z])=>({x,z,type,taken:false}));
}

export class Village {
  constructor() {
    this.mushrooms=collectables('mushroom',[[-12.9,11],[-15.1,13],[-20.8,13],[-17,17],[-17,21],[-21.5,18.5]]);
    this.scrap=collectables('copper',[[-14.4,42],[-19,45],[-21.2,39.5],[-16,48]]);
    this.destination='station';
    this.dress=0;
    this.money=0;
    this.chocolate=false;
    this.catchCount=0;
    this.visited=false;
    this.dogs=[{x:16,z:10,home:10,yaw:0},{x:18,z:17,home:17,yaw:0}];
    this.dig=0;
    this.bite=0;
    this.nextBite=0;
    this.supper=false;
  }
  nearby(p) {
    const find=[...this.mushrooms,...this.scrap].find(item=>!item.taken && hyp(p,item)<1.52);
    if(find)return find;
    for(const [name,pos] of Object.entries(destinations)) {
      if(['home','pond','shop','scale','station'].includes(name) && hyp(p,pos)<2.24)return name;
    }
    return null;
  }
  get count() {return this.mushrooms.filter(m=>m.taken).length;}
  get wires() {return this.scrap.filter(m=>m.taken).length;}
  get goal() {
    if(this.destination==='yard' && this.wires===this.scrap.length) return this.money||this.chocolate?'shop':'scale';
    if(this.destination==='wood' && this.count===this.mushrooms.length)return 'home';
    return this.destination;
  }
  target(p) {
    const goal=this.goal;
    const list=goal==='wood'?this.mushrooms:goal==='yard'?this.scrap:[];
    const next=list.filter(m=>!m.taken).sort((a,b)=>hyp(p,a)-hyp(p,b))[0];
    return next||destinations[goal];
  }
  waypoint(p,boards=[]) {
    const q=this.crossing(p,boards);
    return this.guide?this.guide(p,q):q;
  }
  crossing(p,boards) {
    const dest=this.target(p);
    const forward=p.z<dest.z;
    for(const i of forward?[0,1,2]:[2,1,0]){
      const [a,b]=channels[i];
      if(Math.min(p.z,dest.z)>=b || Math.max(p.z,dest.z)<=a)continue;
      const broken=boards.some(bd=>bd.z>a && bd.z<b && bd.age>=0 && (forward?bd.z>p.z:bd.z<p.z));
      const x=(p.x>10 || dest.x>10 && p.x>4)?17:bridgeX(i)+(broken?2.28:0);
      const near=forward?a-1:b+1,far=forward?b+1:a-1;
      const approach=forward?p.z<near-.5:p.z>near+.5;
      const lineUp=Math.abs(p.x-x)>1.05 && (forward?p.z<=a:p.z>=b);
      return {x,z:approach||lineUp?near:far};
    }
    return dest;
  }
  verb(run) {
    const item=this.nearby(run.player);
    if(item?.type==='mushroom')return 'В корзинку';
    if(item?.type==='copper')return this.dig===item?'Достать':'Копать';
    if(item==='home')return this.count===this.mushrooms.length&&!this.supper?'Жарить грибы':'Сменить платье';
    if(item==='pond')return this.bite?'Подсечь!':this.nextBite?'Ждём…':'Закинуть удочку';
    if(item==='scale')return 'Сдать медь';
    if(item==='station' && this.visited)return 'Кристина';
    if(item==='shop')return 'Шоколадка · 23 ₽';
    return '';
  }
  act(run) {
    const item=this.nearby(run.player);
    if(!item)return;
    if(item.type==='mushroom') {
      item.taken=true;
      this.destination='wood';
      run.say(this.count===this.mushrooms.length?'На жарёху хватит! Беги домой.':'В корзинке '+this.count+' из '+this.mushrooms.length);
    } else if(item.type==='copper') {
      this.destination='yard';
      if(this.dig!==item){this.dig=item;run.say('Подкопала! Теперь тяни.');return;}
      item.taken=true;
      this.dig=null;
      run.say(this.goal==='scale'?'Всё собрала! Теперь в приёмку.':'Медь · '+this.wires+' из '+this.scrap.length);
    } else if(item==='station' && this.visited) {
      run.say(this.supper?'Кристина: «Пойдём на твою жарёху!»':'Кристина: «За грибами сходим? Я знаю полянку!»',3);
      this.destination=this.supper?'home':'wood';
    } else if(item==='scale') {
      if(this.money||this.chocolate)return run.say('Медь уже сдана');
      if(this.wires<this.scrap.length){this.destination='yard';return run.say('Для сдачи собери все четыре мотка');}
      this.money=24;this.destination='shop';run.say('За медь дали 24 ₽. Хватит на шоколадку!');
    } else if(item==='shop') {
      if(this.chocolate)return run.say('Шоколадка уже в кармане');
      if(this.money<23){this.destination='yard';return run.say('Заработай на шоколадку на старом лесопункте');}
      this.money-=23;this.chocolate=true;run.lives++;run.say('Медяха на шоколадку! +1 жизнь',3);
    } else if(item==='home') {
      if(!this.supper && this.count===this.mushrooms.length){
        this.supper=true;run.lives++;run.say('Жарёха готова! +1 жизнь');return;
      }
      this.dress=(this.dress+1)%4;
      run.say(['Летний сарафан','Васильки','Земляника','Мята'][this.dress]);
    } else if(item==='pond') {
      if(!this.nextBite && !this.bite){run.player.yaw=Math.atan2(6-run.player.x,25.5-run.player.z);this.nextBite=run.time+1.3+Math.random()*1.8;run.say('Жди, пока клюнет…');}
      else if(this.bite){this.bite=0;this.catchCount++;run.say('Попалась! Улов · '+this.catchCount);}
      else{this.nextBite=0;run.say('Рано! Закинь ещё раз');}
    }
  }
  update(run,dt) {
    const p=run.player;
    if(this.dig && hyp(this.dig,p)>1.6)this.dig=null;
    if(hyp(p,destinations.pond)>2.24){this.bite=this.nextBite=0;}
    if(this.nextBite && run.time>=this.nextBite){
      this.nextBite=0;this.bite=run.time+1.13;run.say('Клюёт!',1.1);
    }
    if(this.bite && run.time>this.bite){this.bite=0;run.say('Уплыла! Пробуй ещё');}
    for(const dog of this.dogs){
      const chase=p.x>11 && p.z<22 && hyp(p,dog)<6;
      const x=chase?p.x:16+Math.sin(run.time+dog.home)*2;
      const z=chase?p.z:dog.home;
      const d=Math.hypot(x-dog.x,z-dog.z);
      if(d>.06){
        dog.yaw=Math.atan2(x-dog.x,z-dog.z);
        const t=Math.min(1,dt*(chase?3.7:1.7)/d);
        dog.x+=(x-dog.x)*t;dog.z+=(z-dog.z)*t;
      }
      if(hyp(p,dog)<.65 && p.y<.65 && run.immune<=0){
        run.damage(false);run.say('Перепрыгни собаку или обеги двор!');
      }
    }
  }
}
