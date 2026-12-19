// Small polyphonic score. Schedule on the audio clock, independently of WebGL FPS.
const notes=[
 [50,57,62,66,69,74],[45,57,61,64,69,73],[47,54,59,62,66,71],[43,55,59,62,67,71],
 [50,57,62,66,69,74],[42,54,57,61,66,69],[43,55,59,62,67,71],[45,52,57,61,64,69]
];
const tune=[
 [74,0,76,78,0,81,78,0],[76,0,73,0,69,0,0,0],[71,0,74,0,78,76,74,0],[71,0,69,67,0,0,0,0],
 [69,0,74,76,78,0,81,0],[85,0,81,0,78,0,76,0],[74,0,71,69,67,0,71,0],[69,0,73,0,76,0,0,0],
 [78,0,81,0,83,81,78,0],[76,0,81,0,73,0,0,0],[74,0,78,0,76,74,71,0],[67,0,71,0,74,0,0,0],
 [78,0,76,74,69,0,74,0],[73,0,69,0,66,0,0,0],[67,0,71,74,0,71,69,0],[76,0,73,0,69,0,0,0]
];
const hz=n=>440*2**((n-69)/12);
let ctx,sfx,music,noise,next=0,beat=0,paused=false;
export const preferences={music:true,sfx:true};
try{
  for(const k in preferences)preferences[k]=localStorage.getItem('zeleny3d-'+k)!=='0';
}catch{}
function levels(){
  if(!ctx)return;
  music.gain.setTargetAtTime(preferences.music && !paused?.37:0,ctx.currentTime,.075);
  sfx.gain.setTargetAtTime(preferences.sfx?.62:0,ctx.currentTime,.015);
}
export function quiet(on){paused=on;levels();}
export function toggle(k){
  preferences[k]=!preferences[k];levels();
  try{localStorage.setItem('zeleny3d-'+k,preferences[k]?'1':'0');}catch{}
}
function voice(bus,f,end,dur,volume,delay=0,type='sine'){
  const start=ctx.currentTime+Math.max(0,delay),stop=start+dur,amp=ctx.createGain();
  let source;
  if(type==='noise'){
    source=ctx.createBufferSource();source.buffer=noise;
    const filter=ctx.createBiquadFilter();
    filter.type='bandpass';filter.Q.value=.85;
    filter.frequency.setValueAtTime(f,start);filter.frequency.exponentialRampToValueAtTime(end,stop);
    source.connect(filter).connect(amp);
  }else{
    source=ctx.createOscillator();source.type=type;
    source.frequency.setValueAtTime(f,start);source.frequency.exponentialRampToValueAtTime(end,stop);
    source.connect(amp);
  }
  const attack=bus===music?.023:.007;
  amp.gain.setValueAtTime(.00001,start);amp.gain.linearRampToValueAtTime(volume,start+attack);
  amp.gain.exponentialRampToValueAtTime(.00001,stop);
  amp.connect(bus);source.start(start);source.stop(stop+.01);
}
function score(){
  if(!ctx||ctx.state!=='running'||paused||!preferences.music)return;
  next=Math.max(next,ctx.currentTime+.01);
  while(next<ctx.currentTime+.28){
    const bar=Math.floor(beat/8)%16,i=beat%8,delay=next-ctx.currentTime;
    const chord=notes[bar%8],m=tune[bar][i];
    const arp=chord[[0,2,3,4,1,3,5,4][i]];
    if(i%2===0||bar%4!==3)voice(music,hz(arp),hz(arp),1.32,i===0?.17:.071,delay,'triangle');
    if(m){
      voice(music,hz(m),hz(m)*.999,1.58,.107,delay);
      voice(music,hz(m)*2,hz(m)*2,.5,.019,delay);
    }
    beat++;next+=.353;
  }
}
export function unlock(){
  try{
    if(!ctx){
      ctx=new (window.AudioContext||window.webkitAudioContext)();
      sfx=ctx.createGain();music=ctx.createGain();
      const out=ctx.createDynamicsCompressor();
      sfx.connect(out);music.connect(out);out.connect(ctx.destination);
      noise=ctx.createBuffer(1,ctx.sampleRate,ctx.sampleRate);
      const data=noise.getChannelData(0);
      for(let i=0;i<data.length;i++)data[i]=Math.random()*2-1;
      levels();setInterval(score,90);
    }
    if(ctx.state!=='running')ctx.resume().catch(()=>{});
  }catch{/* An unavailable audio device must never block gameplay. */}
}
document.addEventListener('visibilitychange',()=>{if(document.hidden)ctx?.suspend().catch(()=>{});});
const seq={click:[74],coin:[83,90],pick:[72,76],ready:[69,76,81],win:[62,66,69,74,81],lost:[67,63,55],miss:[62,55],metal:[88,95],hook:[83,88],bite:[86,93,86],cash:[76,81,88,93],life:[69,73,76,81],dress:[78,81,85],talk:[67,71,69],save:[74,78,81]};
export function sound(name){
  if(!ctx||ctx.state!=='running'||!preferences.sfx)return;
  const tone=(...p)=>voice(sfx,...p);
  const air=(from,to,d=.22,v=.22,delay=0)=>tone(from,to,d,v,delay,'noise');
  if(seq[name])seq[name].forEach((n,i)=>tone(hz(n),hz(n),name==='click'?.19:.49,name==='click'?.087:.145,i*(name==='win'?.123:.072)));
  switch(name){
    case 'jump':tone(244,740,.32,.18);air(370,1150,.18,.07);break;
    case 'goose':tone(420,228,.29,.16,0,'triangle');tone(560,320,.24,.12,.093,'triangle');break;
    case 'bark':tone(196,94,.21,.15,0,'triangle');air(720,270,.17,.3);tone(205,103,.17,.11,.19,'triangle');break;
    case 'hurt':tone(280,66,.43,.21,0,'triangle');air(640,170,.29);break;
    case 'land':air(465,86,.18,.24);tone(128,60,.115,.13);break;
    case 'step':air(620+Math.random()*320,180,.11,.13);break;
    case 'plank':tone(323,86,.18,.15,0,'triangle');air(2100,236,.19,.18);break;
    case 'throw':case 'cast':air(480,3200,name==='cast'?.5:.24,.25);break;
    case 'crack':air(1850,142,.36,.42);tone(207,66,.3,.21,0,'triangle');air(1800,440,.18,.23,.1);break;
    case 'stone':tone(480,123,.13,.12);air(1300,460,.14);break;
    case 'dig':air(370,130,.27,.39);air(2900,391,.39,.23,.053);break;
    case 'pull':tone(249,693,.22,.13,0,'triangle');air(1290,190,.28);break;
    case 'water':case 'bite':air(510,2000,.43,.33);air(4200,510,.46,.17,.07);tone(530,126,.26,.14);break;
    case 'bubble':tone(310,780,.154,.12);tone(427,830,.137,.095,.13);break;
    case 'reel':tone(790,490,.067,.071,0,'triangle');air(3180,920,.074,.09);break;
    case 'cook':air(3900,870,.8,.19);tone(680,860,.37,.105,.21);break;
    case 'dress':air(2100,670,.3,.13);break;
    case 'eat':air(1140,530,.198,.27);air(2370,680,.23,.23,.16);break;
    case 'bird':tone(1680,2390,.21,.029);tone(2120,1550,.24,.024,.17);break;
  }
}
