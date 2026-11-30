import { Game } from './game.js';
import { IMG } from './assets.js';
import { input } from './input.js';

export const river = {
  id:'river', age:'child', theme:'river',
  map:['','','','','','','','','','  P                                   F',
    '#'.repeat(42),'#'.repeat(42)],
};
export class River extends Game {
  reset(){
    super.reset();
    this.ride=null;
    this.fish=[7,18,29].map(col=>({x:col*48,home:col*48,y:406,dir:1,rest:0}));
    this.art={
      background(ctx,theme,x,y,w,h){
        if(IMG.river)ctx.drawImage(IMG.river,0,0,w,h);
      },
      terrain(){},finish(ctx,x,y){if(IMG.sign)ctx.drawImage(IMG.sign,x-20,y-58,42,58)},
    };
  }
  updatePlayer(dt){
    const p=this.player;
    if(this.ride){
      const f=this.ride;
      if(p.buffer>0 || f.x>=f.end){
        this.ride=null;f.rest=1.2;f.home=f.x;f.dir=-1;
        p.vy=p.buffer>0?-690:-340;p.buffer=0;p.invuln=Math.max(p.invuln,.45);
      }else{
        f.x+=175*dt;p.x=f.x+22;p.y=f.y-p.h;p.vx=0;p.vy=0;
        p.invuln=Math.max(0,p.invuln-dt);p.throwCd-=dt;p.throwAnim=Math.max(0,p.throwAnim-dt);
        return;
      }
    }
    const feet=p.y+p.h;
    // Вода смягчает падение, удержание прыжка позволяет дольше планировать.
    if(p.vy>0)p.vy=Math.min(p.vy,input.jump?170:360);
    super.updatePlayer(dt);
    for(const f of this.fish){
      f.rest=Math.max(0,f.rest-dt);
      f.x+=f.dir*86*dt;
      if(Math.abs(f.x-f.home)>82)f.dir=f.x>f.home?-1:1;
      if(f.rest || this.state!=='play' || p.x+p.w<f.x || p.x>f.x+78)continue;
      if(feet<=f.y+4 && p.y+p.h>=f.y && p.vy>=0){
        this.ride=f;f.end=Math.min(f.x+230,(36*48));f.dir=1;
        p.y=f.y-p.h;p.onGround=false;p.buffer=0;break;
      }
      if(p.invuln<=0 && p.y<f.y+23 && p.y+p.h>f.y+4)this.hurt(p.x<f.x?-1:1);
    }
  }
  drawObstacles(ctx){
    if(!IMG.pike)return;
    for(const f of this.fish){
      ctx.save();ctx.translate(f.x+(f.dir<0?82:0),f.y);
      ctx.scale(f.dir,1);ctx.drawImage(IMG.pike,0,0,82,28);ctx.restore();
    }
  }
}
