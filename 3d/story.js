import {channels,finish,Run} from './world.js';

const recordKey='polina-story-3d-1';
export function bestTime(){
  try { const n=Number(localStorage.getItem(recordKey));return n>0&&isFinite(n)?n:0; }
  catch{return 0;}
}
export function clock(seconds){
  const t=Math.round(seconds*100);
  return Math.floor(t/6000)+':'+String(Math.floor(t/100)%60).padStart(2,'0')+','+String(t%100).padStart(2,'0');
}
export function record(seconds){
  if(bestTime() && bestTime()<=seconds)return false;
  try{localStorage.setItem(recordKey,String(seconds));return true;}catch{return false;}
}

// The route shares the village's three waterways and physics, but has its own
// scene, checkpoints, enemies and inventory. Only the dress travels with Polina.
export function race(sound,dress=0){
  const items=[],walls=[],boards=[],coins=[],checkpoints=[20,32,60,73,85];
  const add=(name,x,z,scale=1,yaw=0,y=0)=>items.push({name,x,z,scale,yaw,y});
  const front=-Math.PI/2;
  for(let z=-40;z<=150;z+=3){
    add('spruce',-26+4*Math.sin(z),z,1.5+.66*Math.cos(z*3),z);
    if(channels.some(([a,b])=>z>=a-1&&z<=b+1))continue;
    add(z%2?'birch':'spruce',-17+2*Math.sin(z),z,1.25+.45*Math.cos(z),z);
    if(z%2)add('bush',-4.8,z,.86,z);
    add('flowers',-2.4-.48*Math.cos(z),z,.85,z);
    add('flowers',2.5+.42*Math.sin(z),z,.67,z);
    if(z%4===0)add('birch',-5.6,z,1,z);
  }
  for(let z=-30;z<145;z+=6)add('rail',-13,z,1,front);
  for(const z of [-5,7,17,36,51,91])add(z%2?'cabin':'house',-8,z,.9,front);
  for(const z of [-3,-1,5,7,9,14,16,32,34,42,44,46,52,54,56,91,93,95,102])add('fence',-3.6,z,.99);
  add('station',-7.5,finish+2,1.08,front);
  for(const z of [0,finish])for(const side of [-1,1])add('flag',side*1.75,z,z?1.45:1,front);
  for(const z of checkpoints)add('flag',-1.4,z,1,front);
  for(const z of [13,39,54,95,101]){
    add('fence',0,z,1,front);
    walls.push({x:0,z,dx:1,dz:.08,h:1.01});
  }
  for(const [i,[a,b]] of channels.entries()){
    for(const z of [a,b]){
      add('bank',0,z);
      for(const x of [-1.6,1.6])add('post',x,z);
      for(let k=0;k<6;k++)add('rock',-3-k*1.4,z,.6+.25*Math.sin(k),k);
    }
    for(let z=a+.5;z<b;z++)add('pad',-2.8+Math.sin(z),z,.6,z,-.24);
    // A permanent island remains reachable even if all planks have fallen.
    const mid=(a+b)/2;
    for(const x of [-.65,.65])add('rock',x,mid,1.58,0,-.52);
    for(const dz of [-.5,0,.5])add('board',0,mid+dz,1,0,.16);
    walls.push({x:0,z:mid,dx:1.65,dz:.72,h:.16});
    if(i!==1)for(let z=a+.25;z<b;z+=.5){
      if(Math.abs(z-mid)>.72)boards.push({x:0,z,age:-1});
    }
  }
  const boxes=[7,34.8,45,46,58,89,104].map(z=>({x:0,z,alive:true}));
  const geese=[18,50,87,99].map(z=>({x:0,z,home:z,alive:true,yaw:Math.PI}));
  const jumps=[7,13,18,26,35,39,45.5,50,54,58,65.4,68.6,79.5,88,95,100,104];
  for(let z=2;z<finish;z+=2){
    const d=Math.min(...jumps.map(j=>Math.abs(j-z)));
    coins.push({x:0,z,y:.84+Math.max(0,1.47-.25*d*d),collected:false});
  }
  const run=new Run(sound,{story:true,village:{dress},items,walls,boards,coins,boxes,geese,checkpoints});
  run.ammo=6;
  return run;
}
