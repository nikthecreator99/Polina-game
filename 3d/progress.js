import {Run,flags,finish,channels} from './world.js';
import {destinations} from './village.js';
const key='polina-zeleny-3d-1';
const props=['destination','money','chocolate','supper','dress','catchCount','visited','records'];
const lists={coins:'collected',geese:'alive',boxes:'alive',mushrooms:'taken',scrap:'taken'};
export function saveWalk(run,yaw,dolly) {
  try {
    if(run.lives<=0){localStorage.removeItem(key);return;}
    const v=run.village, data={yaw,dolly,checkpoint:run.checkpoint,lives:run.lives,ammo:run.ammo};
    const p=run.player;
    if(p.ground && !channels.some(([a,b])=>p.z>a-.4&&p.z<b+.4)) data.position=[p.x,p.y,p.z,p.yaw];
    for(const k of props)data[k]=v[k];
    for(const [k,prop] of Object.entries(lists))data[k]=(run[k]||v[k]).map(x=>x[prop]);
    data.broken=run.boards.map(x=>x.age>=0);
    localStorage.setItem(key,JSON.stringify(data));
  }catch{/* Private browsing or full storage. */}
}
export function restoreWalk() {
  try {
    const d=JSON.parse(localStorage.getItem(key));
    if(!d || !Object.hasOwn(destinations,d.destination) || ![0,...flags].includes(d.checkpoint))return;
    if(![d.lives,d.ammo,d.yaw,d.dolly,d.dress].every(Number.isFinite)||d.lives<=0||d.dolly<.75||d.dolly>1.5||![0,1,2,3].includes(d.dress))return;
    const r=new Run(),v=r.village;
    for(const k of props)v[k]=d[k]??v[k];
    for(const [k,prop] of Object.entries(lists))(r[k]||v[k]).forEach((obj,i)=>obj[prop]=!!d[k][i]);
    r.boards.forEach((b,i)=>b.age=d.broken[i]?1:-1);
    r.score=r.coins.filter(c=>c.collected).length;
    r.checkpoint=d.checkpoint;r.lives=d.lives;r.ammo=d.ammo;
    const [x,y,z,yaw]=d.position||[0,0,d.checkpoint,0];
    if(![x,y,z,yaw].every(Number.isFinite)||Math.abs(x)>23.5||z< -5||z>finish+.25)return;
    Object.assign(r.player,{x,y,z,yaw});
    r.progress=z;r.immune=2;
    return {run:r,yaw:d.yaw,dolly:d.dolly};
  }catch{/* Ignore incompatible saves. */}
}
