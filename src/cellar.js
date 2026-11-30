import { Game } from './game.js';
import { IMG } from './assets.js';

export const cellar = {
  age:'child', theme:'cellar', id:'cellar',
  map:['','','','','','','','                                F',
    '                          ========','  P      B       B    ====',
    '############  ##########           ','############  ##########           '],
};
export class Cellar extends Game {
  reset(){
    super.reset();
    this.art={
      background(ctx,theme,x,y,w,h){
        if(IMG.cellar)ctx.drawImage(IMG.cellar,0,0,w,h);
      },
      finish(ctx,x,y){ if(IMG.sign)ctx.drawImage(IMG.sign,x-20,y-56,40,56); },
    };
    this.bats=[8,17,21].map((col,i)=>({home:col*48,phase:i*2,x:0,y:0}));
  }
  update(dt){
    super.update(dt);
    const p=this.player;
    for(const bat of this.bats){
      bat.x=bat.home+Math.sin(this.time*2+bat.phase)*85;
      bat.y=403+Math.sin(this.time*3+bat.phase)*48;
      if(this.state==='play' && p.invuln<=0 && p.x<bat.x+36 && p.x+p.w>bat.x &&
        p.y<bat.y+22 && p.y+p.h>bat.y)this.hurt(p.x<bat.x?-1:1);
    }
  }
  drawObstacles(ctx){
    for(const b of this.bats)if(IMG.bat)ctx.drawImage(IMG.bat,b.x-4,b.y-2,46,27);
  }
}
