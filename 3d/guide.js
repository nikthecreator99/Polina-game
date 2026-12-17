// One half-metre navigation grid per walk. Jumpable obstacles stay on the route.
// The field is rebuilt only when the target or the next crossing changes.
export function makeGuide(walls) {
  const width=99, height=231, size=width*height;
  const id=(x,z)=>Math.round(x*2)+49+(Math.round(z*2)+12)*width;
  const point=i=>({x:(i%width-49)*.5,z:(Math.floor(i/width)-12)*.5});
  const occupied=new Uint8Array(size);
  const to=new Int32Array(size), queue=new Int32Array(size);
  const directions=[1,-1,width,-width,width+1,width-1,1-width,-width-1];
  for(let i=0;i<size;i++){
    const {x,z}=point(i);
    occupied[i]=Math.abs(x)>23.5||z< -5||z>108.25 ||
      walls.some(w=>w.h>1.5 && Math.abs(x-w.x)<w.dx+.48 && Math.abs(z-w.z)<w.dz+.48);
  }
  let previous=-1;
  function field(goal){
    previous=goal;
    to.fill(-1);
    let end=1;
    queue[0]=goal;
    to[goal]=goal;
    for(let at=0;at<end;at++){
      const i=queue[at];
      for(const d of directions){
        const j=i+d;
        if(to[j]!==-1 || occupied[j])continue;
        if(Math.abs(d)>width/2 && Math.abs(d)!==width){
          const row=Math.sign(d)*width;
          if(occupied[i+row]||occupied[j-row])continue;
        }
        to[j]=i;queue[end++]=j;
      }
    }
  }
  function clear(p,q) {
    const steps=Math.ceil(Math.hypot(q.x-p.x,q.z-p.z)*3);
    for(let j=1;j<=steps;j++){
      const t=j/steps;
      if(occupied[id(p.x+(q.x-p.x)*t,p.z+(q.z-p.z)*t)])return false;
    }
    return true;
  }
  return (p,q)=>{
    if(clear(p,q))return q;
    const goal=id(q.x,q.z);
    if(goal!==previous)field(goal);
    let i=id(p.x,p.z);
    if(to[i]<0)i=directions.map(d=>i+d).find(j=>to[j]>=0);
    if(i==null || i===goal)return q;
    let answer=point(to[i]);
    for(let j=0;j<16 && i!==goal;j++){
      i=to[i];
      const next=point(i);
      if(!clear(p,next))break;
      answer=next;
    }
    return answer;
  };
}
