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
      enemy(ctx,b){if(b.alive && IMG.bat)ctx.drawImage(IMG.bat,b.x-4,b.y-2,46,27)},
      finish(ctx,x,y){ if(IMG.sign)ctx.drawImage(IMG.sign,x-20,y-56,40,56); },
    };
    this.enemies=[8,17,21].map((col,i)=>({home:col*48,phase:i*2,x:col*48,y:403,w:36,h:22,alive:true}));
  }
  updateEnemies(dt){
    const p=this.player;
    for(const bat of this.enemies){
      if(!bat.alive)continue;
      bat.x=bat.home+Math.sin(this.time*2+bat.phase)*85;
      bat.y=403+Math.sin(this.time*3+bat.phase)*48;
      if(this.state!=='play' || p.x>=bat.x+36 || p.x+p.w<=bat.x || p.y>=bat.y+22 || p.y+p.h<=bat.y)continue;
      if(p.vy>0 && p.y+p.h-bat.y<Math.max(5,p.vy*dt+3)){
        this.killEnemy(bat,0);p.vy=-525;
      }else if(p.invuln<=0)this.hurt(p.x<bat.x?-1:1);
    }
  }
}
