import {height,cell} from './outings.js';

function garden(a,draw,t,keyboard) {
  for(let i=0;i<18;i++){
    const {x,z}=cell(i);
    const exposed=a.path.slice(0,a.found).includes(i);
    draw(exposed||a.missed.has(i)?'hole':'soil',x,0,z,i*2.1);
    if(keyboard && a.stage==='aim' && i===a.cursor)draw('trail',x,.09,z,0,1.04);
  }
  for(let i=0;i<a.found;i++){
    const {x,z}=cell(a.path[i]);
    if(i===a.found-1)draw('trail',x,.06,z,t,.94+.065*Math.sin(t*6));
    if(i===a.path.length-1)break;
    const q=cell(a.path[i+1]);
    const yaw=Math.atan2(q.x-x,q.z-z);
    if(i===a.found-1){
      draw('wire',x,.158,z,yaw,.82);
      if(a.level===0 || a.time-a.hitTime>2.6)draw('marker',q.x,.56+.08*Math.cos(t*5),q.z,0,.97,1);
    }else draw('wire',x,0,z,yaw,Math.hypot(q.x-x,q.z-z));
  }
  const first=cell(a.path[0]);
  draw('copper',first.x,.18,first.z,0,1.01+.11*a.progress,-.8);
  const age=t-a.hitTime;
  if(age<.47){
    const {x,z}=cell(a.lastHit);
    draw('spade',x+.03,.24+age*1.6,z-.21,-.55,1.2,-age*1.4);
    for(let j=0;j<10;j++)draw('clod',x+age*Math.sin(j*2.4)*1.6,.2+age*(3+j*.18-11*age),z+age*Math.cos(j*2.4),t+j,1);
  }
}
function lake(a,draw,t){
  const casting=a.stage==='cast',fight=a.stage==='reel',bite=a.stage==='bite';
  const target=a.hook||{x:(a.meter-.5)*4.4,z:.3};
  if(a.stage==='aim'){
    draw('ripple',(a.center-.5)*4.4,.018,.3,0,.49+.045*Math.sin(t*5));
    draw('marker',target.x,.38,target.z,0,1.19,-1);
    return;
  }
  const k=casting?a.age/.54:1;
  const x=k*target.x+(fight?.49*Math.sin(t*4):0);
  const z=-3*(1-k)+k*target.z-(fight?a.progress*1.53:0);
  const y=casting?Math.sin(k*Math.PI)*2.25:bite?-.48:fight?-.025:.044*Math.sin(t*5)-(a.stage==='wait' && Math.abs(a.age-.86)<.13?.118:0);
  if(!a.done)draw('lineThread',x,.13,z,Math.PI,6);
  if(!a.done)draw('float',x,y,z,t,1,Math.sin(t*3)*.13);
  if(!casting && !a.done){
    for(let i=0;i<2;i++)draw('ripple',x,.024,z,t*.42+i,.21+((t*.68+i*.43)%.9));
    if(bite || fight && a.rush)for(let i=0;i<14;i++){
      const f=(t*1.56+i*.31)%1;
      draw('drop',x+f*Math.sin(i*8),f*(1-f)*2.89,z+f*Math.cos(i*8),i,1-f*.54,f*2);
    }
  }
  if(a.stage==='win'){
    const yaw=1.57+.12*Math.sin(t*3),size=1.53+a.difficulty*.91;
    for(const name of [a.fish.mesh,a.fish.mesh+'Tail'])draw(name,0,.71+.073*Math.sin(t*4),.26,yaw,size,.09*Math.cos(t*3));
  }
}
export function closeup(a,draw,gl,u,aspect,keyboard){
  const h=height(aspect),w=h*aspect,t=a.time+a.displayTime;
  gl.uniform2f(u.closeup,w,h);
  gl.uniform1f(u.time,t);
  gl.uniform1f(u.surface,a.fishing?3:4);
  draw('field',0,0,0);
  gl.uniform1f(u.surface,0);
  for(let i=0;i<16;i++){
    const sign=i%2?-1:1;
    const x=sign*(3.98+Math.sin(i*2)*.26),z=(i%8-3.5)*1.07;
    if(a.fishing){
      draw(i%3?'rush':'pad',x,-.004,z,i,.58+.26*Math.cos(i));
      if(i%3===0)draw('pad',x*.85,.015,z+.26,i,.58);
    }else{
      draw(i%2?'tuft':'bush',x+.36*sign,0,z,i,.78);
      draw('buttercup',x,0,z,i,.67);
    }
  }
  for(let i=-7;i<8;i++){
    const b=i%2?1:-1;
    const z=b*(2.87+.17*Math.sin(i*4));
    if(a.fishing){
      draw('pad',i,.02,z,i,.54);
      if(i%3===0)draw('rush',i-.5,0,z+b*.74,i,.89);
    }else{
      draw('rock',i,-.15,z,i,.86);
      draw('buttercup',i+.38,0,z,i,.92);
    }
  }
  if(a.fishing)lake(a,draw,t);
  else garden(a,draw,t,keyboard);
}
