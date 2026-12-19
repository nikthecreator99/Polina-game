import {channels, path, finish, clamp} from './config.js';
import {closeup} from './closeup.js';

const vertex = `
attribute vec3 point, normal, tint;
uniform vec3 eye, origin;
uniform vec4 look, pose;
uniform vec2 lens,closeup;
uniform float shadow,time,breeze;
varying vec3 color, world;
varying float distanceZ;
void main(){
  float scale=length(pose.xy);
  mat3 basis=mat3(pose.x,0.,-pose.y, pose.y*pose.w,scale*pose.z,pose.x*pose.w, pose.y*pose.z,-scale*pose.w,pose.x*pose.z);
  world=basis*point+origin;
  if(breeze>0.) world.x+=breeze*max(0.,point.y)*sin(time*2.+origin.x*.55+point.z*.45);
  if(breeze<0.) world.x+=.06*max(0.,.94-point.y)*sin(time*4.+point.z*5.);
  vec3 n=normalize(basis*normal);
  float light=dot(n,normalize(vec3(-.55,1.,-.42)));
  color=tint*(.78+.32*max(light,0.)+.09*n.y)+vec3(.02,.032,.06)*(1.-light);
  color+=vec3(.052,.029,.004)*max(0.,light)*smoothstep(0.,2.,world.y);
  if(shadow>.5) {
    world.xz+=world.y*vec2(.55,.42);
    world.y=.012;
  }
  if(closeup.x>0.){
    distanceZ=0.;
    gl_Position=vec4(world.x/closeup.x,(world.z*.88+world.y*.475)/closeup.y,(world.z*.475-world.y*.88)*.024,1.);
    return;
  }
  vec3 p=world-eye;
  float f=dot(p.xz,look.yx);
  float d=f*look.z-p.y*look.w;
  distanceZ=d;
  gl_Position=vec4((p.x*look.x-p.z*look.y)*lens.x,(p.y*look.z+f*look.w)*lens.y,d*1.003-.201,d);
}`;
const fragment = `
precision highp float;
varying vec3 color, world;
varying float distanceZ;
uniform float shadow, surface, time, story;
float hash(vec2 p) {
  vec3 q=fract(p.xyx*vec3(.1031,.1030,.0973));
  q+=dot(q,q.yzx+33.33);
  return fract((q.x+q.y)*q.z);
}
float noise(vec2 p){
  vec2 i=floor(p),f=fract(p);
  f=f*f*(3.-2.*f);
  return mix(mix(hash(i),hash(i+vec2(1,0)),f.x),mix(hash(i+vec2(0,1)),hash(i+1.),f.x),f.y);
}
void main(){
  vec3 c=color;
  vec2 p=world.xz;
  float fog=smoothstep(12.,51.,distanceZ);
  if(shadow>.5) {
    if((p.y>23. && p.y<29.) || (p.y>64. && p.y<70.) || (p.y>77. && p.y<82.)) discard;
    gl_FragColor=vec4(.09,.15,.18,.29*(1.-fog));return;
  }
  if(surface>.5){
    float fleck= noise(p*1.4);
    if(surface>3.5){
      float edge=max(abs(p.x)*.54,abs(p.y))+.34*fleck+.1*noise(p*12.);
      vec3 soil=mix(vec3(.36,.18,.09),vec3(.78,.47,.23),.54*fleck+.46*noise(26.*p));
      c=mix(soil,vec3(.26,.42,.11)+.3*fleck,smoothstep(2.16,2.56,edge));
    }else if(surface>2.5){
      float swell=noise(p*vec2(2.,6.)+vec2(.5*time,.73*time));
      float ring=abs(sin(p.y*14.+swell*3.+time));
      float edge=smoothstep(.8,3.6,abs(p.y)+.18*abs(p.x));
      c=mix(vec3(.015,.31,.43),vec3(.08,.74,.69),swell*.46+fleck*.33+edge*.25);
      c+=vec3(.23,.39,.36)*smoothstep(.976,1.,ring)*smoothstep(.48,.74,swell);
    }else if(surface>1.5){
      float wave=noise(vec2(p.x*1.7+time,p.y*12.+time*.9));
      c=mix(vec3(.06,.49,.63),vec3(.46,.89,.84),wave);
      c+=.35*smoothstep(.72,.85,wave);
    }else{
      float grain=noise(p*20.);
      float side=abs(p.x-sin(p.y*.103)*3.);
      float lane=min(min(abs(p.y-10.),abs(p.y-40.)),min(abs(p.y-48.),abs(p.y-90.)));
      side=min(side,1.38+min(length(vec2(lane,max(0.,abs(p.x)-17.))),abs(p.x-17.)+max(0.,p.y-94.)));
      if(story>.5)side=abs(p.x)*1.27;
      float edge=side+.38*fleck+grain*.18;
      vec3 grass=mix(vec3(.34,.6,.14),vec3(.69,.82,.23),.46*fleck+.54*noise(p*.38));
      vec3 road=mix(vec3(.81,.568,.305),vec3(1.,.855,.54),.34*fleck+.29*grain+.25);
      road-=.047*(1.-smoothstep(.07,.24,abs(side-1.23)));
      c=mix(road,grass,smoothstep(2.48,2.73,edge))+.073*(grain-.5);
    }
  }
  gl_FragColor=vec4(mix(c,vec3(.64,.848,.948),fog),1.);
}`;

function unpack(buffer) {
  const src=new DataView(buffer);
  let at=0;
  const byte=()=>src.getUint8(at++);
  const uint=()=>{at+=2;return src.getUint16(at-2,true);};
  const coord=()=>{at+=2;return src.getInt16(at-2,true)/1000;};
  const colors=Array.from({length:byte()},()=>[byte()/255,byte()/255,byte()/255]);
  const meshes={};
  while(at<buffer.byteLength) {
    const name=String.fromCharCode(...Array.from({length:byte()},byte));
    const count=uint(), faces=uint();
    const points=Array.from({length:count},()=>[coord(),coord(),coord()]);
    const data=[];
    for(let i=0;i<faces;i++){
      const a=points[uint()],b=points[uint()],c=points[uint()],color=colors[byte()];
      const u=b.map((v,k)=>v-a[k]),v=c.map((v,k)=>v-a[k]);
      const n=[u[1]*v[2]-u[2]*v[1],u[2]*v[0]-u[0]*v[2],u[0]*v[1]-u[1]*v[0]];
      for(const pt of [a,b,c]) data.push(...pt,...n,...color);
    }
    meshes[name]=new Float32Array(data);
  }
  return meshes;
}

export function renderer(gl,buffer) {
  const program=gl.createProgram();
  for(const [type,source] of [[gl.VERTEX_SHADER,vertex],[gl.FRAGMENT_SHADER,fragment]]){
    const shader=gl.createShader(type);
    gl.shaderSource(shader,source);
    gl.compileShader(shader);
    if(!gl.getShaderParameter(shader,gl.COMPILE_STATUS)) throw Error(gl.getShaderInfoLog(shader));
    gl.attachShader(program,shader);
  }
  gl.linkProgram(program);
  if(!gl.getProgramParameter(program,gl.LINK_STATUS)) throw Error(gl.getProgramInfoLog(program));
  gl.useProgram(program);
  const u={};
  for(const name of ['eye','look','closeup','lens','origin','pose','shadow','story','surface','time','breeze']) u[name]=gl.getUniformLocation(program,name);
  const meshes=unpack(buffer);
  for(const [index,shade] of [[1,[.29,.61,.96]],[2,[.95,.23,.35]],[3,[.24,.8,.58]],[4,[.68,.4,.93]]]) {
    const data=meshes.girl.slice();
    for(let i=6;i<data.length;i+=9){
      if(data[i]>.98 && data[i+1]>.68 && data[i+2]<.32) {
        const factor=data[i+1]/.81;
        data.set(shade.map(v=>v*factor),i);
      }
    }
    meshes['girl'+index]=data;
  }
  const blonde=meshes.head.slice();
  for(let i=6;i<blonde.length;i+=9)if(blonde[i]>.41&&blonde[i]<.7 && blonde[i+1]<.4){
    blonde[i]*=1.53;blonde[i+1]*=2;blonde[i+2]*=1.67;
  }
  meshes.friend=blonde;
  function ground(name,bands,y) {
    const verts=[];
    for(const [a,b] of bands){
      for(const [x,z] of [[-60,a],[60,a],[60,b],[-60,a],[60,b],[-60,b]]) verts.push(x,y,z,0,1,0,1,1,1);
    }
    meshes[name]=new Float32Array(verts);
  }
  ground('grass',[[-65,23],[29,64],[70,77],[82,176]],0);
  ground('water',channels,-.25);
  ground('field',[[-40,40]],0);
  const ranges={};
  let offset=0;
  for(const [name,data] of Object.entries(meshes)) {
    ranges[name]=[offset/36,data.length/9];
    offset+=data.byteLength;
  }
  gl.bindBuffer(gl.ARRAY_BUFFER,gl.createBuffer());
  gl.bufferData(gl.ARRAY_BUFFER,offset,gl.STATIC_DRAW);
  for(const [name,data] of Object.entries(meshes)) gl.bufferSubData(gl.ARRAY_BUFFER,ranges[name][0]*36,data);
  ['point','normal','tint'].forEach((name,i)=>{
    const loc=gl.getAttribLocation(program,name);
    gl.enableVertexAttribArray(loc);
    gl.vertexAttribPointer(loc,3,gl.FLOAT,false,36,i*12);
  });
  gl.enable(gl.DEPTH_TEST);
  gl.blendFuncSeparate(gl.SRC_ALPHA,gl.ONE_MINUS_SRC_ALPHA,gl.ZERO,gl.ONE);
  let eyeX,eyeZ,cos,sin,wide;
  const wind={birch:.022,spruce:.012,tuft:.36,flowers:.095,line:.023,girl:-1,girl1:-1,girl2:-1,girl3:-1,girl4:-1};
  let breeze;
  function draw(name,x,y,z,yaw=0,scale=1,pitch=0) {
    const sway=wind[name]||0;
    if(sway!==breeze) {breeze=sway;gl.uniform1f(u.breeze,sway);}
    gl.uniform3f(u.origin,x,y,z);
    gl.uniform4f(u.pose,Math.cos(yaw)*scale,Math.sin(yaw)*scale,Math.cos(pitch),Math.sin(pitch));
    gl.drawArrays(gl.TRIANGLES,...ranges[name]);
  }
  function visible(x,z,r) {
    const dx=x-eyeX,dz=z-eyeZ,d=dx*sin+dz*cos;
    return d>-r && d<49+r && Math.abs(dx*cos-dz*sin)<Math.max(0,d)*wide+2*r;
  }
  function girl(run,shade,friend=false) {
    const p=friend?{x:path(finish)+1.15,z:finish-.9,y:0,yaw:Math.PI+.23,vx:0,vz:0,ground:true}:run.player;
    const moving=Math.min(1,Math.hypot(p.vx,p.vz)/4);
    const swing=p.ground?Math.sin(run.stride)*moving:.58;
    const y=p.y+(p.ground ? .032*moving*Math.abs(Math.cos(run.stride)):0);
    const a=p.yaw;
    const part=(name,x,h,z,pitch=0,yaw=a)=>draw(name,p.x+x*Math.cos(a)+z*Math.sin(a),y+h,p.z-x*Math.sin(a)+z*Math.cos(a),yaw,1,pitch);
    if(!friend && !shade && run.immune>0 && Math.floor(run.time*12)%2) return;
    const dress=friend?4:run.village.dress;
    const lean=.046*moving+(p.ground?0:.065);
    part('girl'+(dress||''),0,0,-lean*.57,lean);
    part(friend?'friend':'head',0,1.16+.009*Math.sin(run.time*3),lean*.64,.035*swing,a+.078*Math.sin(run.time*3));

    for(const s of [-1,1]){
      const leg=-s*swing*.78;
      const knee=leg+Math.max(0,s*Math.cos(run.stride))*moving*.96+(p.ground?0:.49);
      part('leg',s*.093,.566,0,leg);
      part('shin',s*.093,.566-.245*Math.cos(leg),-.245*Math.sin(leg),knee);
      let arm=s*swing*.86-.17;
      if(!p.ground)arm=-.85+s*.44;
      if(friend && s===1)arm=-2.52+.4*Math.sin(run.time*6);

      if(!friend && s===1 && run.cooldown>0)arm=-.3-1.86*Math.sin(run.cooldown*9.8);
      part('arm',s*.208,1.067,0,arm);
    }
  }
  function scene(run,shade) {
    const t=run.time;
    for(const obj of run.items){
      const {x,z,y,yaw,scale,name}=obj;
      if(name!=='bank' && !visible(x,z,scale*3.6)) continue;
      if(shade && (name==='bank'||name==='flowers'||name==='spruce' || Math.hypot(x-eyeX,z-eyeZ)>24)) continue;
      if((name==='flowers'||name==='tuft'||name==='bike'||name==='garden') && Math.hypot(x-eyeX,z-eyeZ)>19) continue;
      // Hide an intervening building while walking behind it or orbiting the camera.
      if(name==='house' || name==='cabin' || ['station','birch','spruce','kiosk','wagon','tank','well','line'].includes(name)) {
        const vx=run.player.x-eyeX,vz=run.player.z-eyeZ;
        const along=clamp(((x-eyeX)*vx+(z-eyeZ)*vz)/(vx*vx+vz*vz),0,.86);
        const radius=name==='station'?3.25:(name==='birch'?.51:name==='spruce'?1.26:name==='well'?.78:name==='line'?.54:3.1)*scale;
        if(Math.hypot(x-eyeX-vx*along,z-eyeZ-vz*along)<radius)continue;
      }
      draw(name,x,y,z,yaw,scale);
    }
    for(const b of run.boxes) if(b.alive && visible(b.x,b.z,1)) draw('box',b.x,0,b.z);
    for(const g of run.geese) if(g.alive && visible(g.x,g.z,1)) draw('goose',g.x,.035*Math.abs(Math.sin(t*10)),g.z,g.yaw);
    if(!run.story){
      const village=run.village;
      for(const dog of village.dogs)if(visible(dog.x,dog.z,1))draw('dog',dog.x,.058*Math.abs(Math.sin(t*10)),dog.z,dog.yaw,1,.05*Math.sin(t*10));
      for(const list of [village.mushrooms,village.scrap])for(const item of list){
        if(!item.taken && visible(item.x,item.z,1)){
          draw(item.type,item.x,item.type==='copper'?-.21:0,item.z,item.z,1.25);
          if(item.type==='copper')draw('soil',item.x,0,item.z,0,.76);
          if(!shade && item.type==='copper' && village.target(run.player)!==item)draw('marker',item.x,.9+.1*Math.sin(t*4),item.z,Math.atan2(sin,cos));
        }
      }
      if(visible(path(finish),finish,3))girl(run,shade,true);
    }else if(!shade){
      for(let i=0;i<5;i++){
        const z=143-(t*7.5)%215+i*7.6;
        if(visible(-13,z,4))draw('train',-13,.13,z,-Math.PI/2);
      }
    }
    girl(run,shade);
    if(shade)return;
    const target=!run.story && run.village.target(run.player);
    if(target && visible(target.x,target.z,2)){
      const height=target.type?1.54:2.31;
      draw('marker',target.x,height+.134*Math.sin(t*3),target.z,Math.atan2(sin,cos),1.85);
    }
    for(let i=0;i<22;i++){
      const x=path(5*i)+(i%2?-3:3)+1.3*Math.cos(t*1.47+i),z=5*i+Math.sin(t+i);
      if(visible(x,z,.5))draw('butterfly',x,1.08+.39*Math.sin(t*4+i),z,t+i,1,.6*Math.sin(15*t));
    }
    for(let i=0;i<7;i++){
      const x=16*Math.sin(.27*t+i*.14),z=14*i+10*Math.cos(.27*t);
      if(visible(x,z,1))draw('bird',x,6+i%3+.4*Math.sin(t*3+i),z,.27*t+1.57,1,.2*Math.cos(t*6));
    }
    if(!run.story && visible(6,24,4)){
      draw('rod',5.22,.15,23.92,.19,1.22);
      for(let i=0;i<6;i++)draw('pad',i%2?8.85:3.65,-.24,24+i*.72,i,.64);
      for(let i=0;i<4;i++)draw('rush',8.52+i*.81,-.25,23.22+i*.19,i,.69);
      draw('ripple',6.42,-.223,26.24,t*.37,.28+(t*.41)%1.04);
    }
    for(const b of run.boards) {
      if(b.age>.9 || !visible(b.x,b.z,2)) continue;
      const drop=Math.max(0,b.age-.31);
      draw('board',b.x,-drop*drop*12,b.z,0,1,drop*4+(b.age>0 ? .065*Math.sin(t*50):0));
    }
    for(const c of run.coins) if(!c.collected && visible(c.x,c.z,.5)) draw('coin',c.x,c.y+.068*Math.sin(t*3+c.z),c.z,t*2.3+c.z*.3);
    for(const s of run.sparks)draw(s.color,s.x,s.y,s.z,t*6,s.color==='coin' ? .22:.095,t*4);
    for(const s of run.shots) draw('rock',s.x,s.y,s.z,t*7,.22);
    if(!run.story && run.player.z>62)for(let i=0;i<6;i++) draw('train',((t*6)%144)-86+i*7.6,.13,finish+10);
  }
  return (run,yaw,width,height,dolly=1,activity=null,keyboard=false)=>{
    const aspect=width/height;
    const p=run.player;
    const distance=(aspect<1?5.4:4.5)*dolly;
    sin=Math.sin(yaw);cos=Math.cos(yaw);
    eyeX=p.x-sin*distance;eyeZ=p.z-cos*distance;
    const pitch=run.story?.18:.247,zoom=run.story?clamp(aspect*1.55,.84,2.3):clamp(aspect*1.8,1.16,2.04);
    if(run.story){
      sin=-1;cos=0;
      eyeX=8.4;eyeZ=p.z+Math.min(2.8,aspect/zoom*2.9);
    }
    gl.uniform1f(u.story,run.story?1:0);
    wide=aspect/zoom;
    gl.viewport(0,0,width,height);
    gl.clear(gl.COLOR_BUFFER_BIT|gl.DEPTH_BUFFER_BIT|gl.STENCIL_BUFFER_BIT);
    gl.uniform3f(u.eye,eyeX,run.story?3.05+Math.max(0,p.y-1)*.28:1+1.67*dolly+Math.max(0,p.y)*.52,eyeZ);
    gl.uniform4f(u.look,cos,sin,Math.cos(pitch),Math.sin(pitch));
    gl.uniform2f(u.lens,zoom/aspect,zoom);
    gl.uniform1f(u.time,run.time);
    gl.uniform1f(u.shadow,0);
    if(activity)return closeup(activity,draw,gl,u,aspect,keyboard);
    gl.uniform2f(u.closeup,0,0);
    gl.uniform1f(u.surface,1);
    draw('grass',0,0,0);
    gl.uniform1f(u.surface,2);
    draw('water',0,0,0);
    gl.uniform1f(u.surface,0);
    scene(run,false);
    // One translucent impression per pixel, even under overlapping branches.
    gl.enable(gl.STENCIL_TEST);
    gl.stencilFunc(gl.EQUAL,0,255);
    gl.stencilOp(gl.KEEP,gl.KEEP,gl.INCR);
    gl.enable(gl.BLEND);
    gl.depthMask(false);
    gl.uniform1f(u.shadow,1);
    scene(run,true);
    gl.depthMask(true);
    gl.disable(gl.BLEND);
    gl.disable(gl.STENCIL_TEST);
  };
}
