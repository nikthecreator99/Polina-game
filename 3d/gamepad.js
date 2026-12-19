// Standard Gamepad mapping. Read a fresh snapshot every frame, including in menus.
export class Controller {
  constructor(){this.id=null;this.previous=[];this.direction='';this.repeatAt=0;}
  read(pads,now){
    const list=Array.from(pads || []).filter(p=>p && p.connected!==false && p.buttons.length>=4);
    const pad=list.find(p=>p.index===this.id) || list[0];
    const lost=this.id!==null && pad?.index!==this.id;
    const held=Array.from(pad?.buttons||[],b=>b.pressed||b.value>.55);
    const pressed=held.map((v,i)=>v&&!this.previous[i]);
    const released=this.previous.map((v,i)=>v&&!held[i]);
    this.id=pad?.index??null;
    this.previous=held;
    const axis=i=>{
      const x=pad?.axes[i]||0;
      return Math.sign(x)*Math.max(0,(Math.abs(x)-.19)/.81);
    };
    const x=held[15]?1:held[14]?-1:axis(0);
    const z=held[12]?1:held[13]?-1:-axis(1);
    const turn=axis(2),zoom=axis(3);
    const dir=Math.max(Math.abs(x),Math.abs(z))<.48?'':Math.abs(x)>Math.abs(z)?
      (x>0?'Right':'Left'):(z>0?'Up':'Down');
    let move='';
    if(dir&&(dir!==this.direction||now>=this.repeatAt)){
      move=dir;
      this.repeatAt=now+(dir!==this.direction?360:155);
    }
    this.direction=dir;
    return {connected:!!pad,lost,pressed,released,move,x,z,turn,zoom,
      used:!!(pressed.some(Boolean)||x||z||turn||zoom)};
  }
}

export function menuInput(root,input){
  const buttons=Array.from(root.querySelectorAll('button:not(:disabled),a')).filter(el=>el.getClientRects().length);
  if(!buttons.length)return;
  let current=buttons.includes(document.activeElement)?document.activeElement:
    buttons.find(b=>b.hasAttribute('data-first'))||buttons[0];
  if(input.move){
    const rect=current.getBoundingClientRect();
    let best=Infinity;
    for(const el of buttons){
      const box=el.getBoundingClientRect();
      const dx=box.left+box.right-rect.left-rect.right;
      const dy=box.top+box.bottom-rect.top-rect.bottom;
      const along={Right:dx,Left:-dx,Up:-dy,Down:dy}[input.move];
      const across=Math.abs(['Up','Down'].includes(input.move)?dx:dy);
      if(along<8 || (across>along*2 && /Left|Right/.test(input.move)))continue;
      const score=along+across*2;
      if(score<best){current=el;best=score;}
    }
  }
  if(current!==document.activeElement){
    current.focus({preventScroll:true});
    current.scrollIntoView({block:'nearest'});
  }
  if(input.pressed[0])current.click();
}
