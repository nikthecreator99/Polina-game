import { Game } from './game.js';
import { TILE } from './levels.js';
import { IMG } from './assets.js';
import { input } from './input.js';
import { drawShadow } from './draw.js';

// Спрайты привязаны нижней серединой к земле или к настилу.
function sprite(ctx, name, x, ground, height, flip = false) {
  const im = IMG[name];
  if (!im) return;
  const width = height * im.width / im.height;
  ctx.save();
  ctx.translate(x, ground);
  if (flip) ctx.scale(-1, 1);
  ctx.drawImage(im, -width / 2, -height, width, height);
  ctx.restore();
}

const forestArt = {
  background(ctx, theme, cx, dy, W, H) {
    const im = IMG.woods;
    if (!im) {
      ctx.fillStyle = '#748758';
      ctx.fillRect(0, 0, W, H);
      return;
    }
    const h = H * 1.12;
    const w = h * im.width / im.height;
    const scroll = Math.max(0, cx * 0.24);
    const first = Math.floor(scroll / w);
    const top = Math.max(H - h, Math.min(0, -h * 0.065 - dy * 0.10));
    for (let i = first; i * w - scroll < W; i++) {
      ctx.save();
      const mirrored = i % 2 !== 0;
      ctx.translate(i * w - scroll + (mirrored ? w : 0), top);
      ctx.scale(mirrored ? -1 : 1, 1);
      ctx.drawImage(im, 0, 0, w + 1, h);
      ctx.restore();
    }
  },
  pickup(ctx, x, y, t) {
    const kind = Math.floor(x / TILE) % 3 === 1 ? 'chanterelle' : 'porcini';
    const glow = 0.55 + 0.4 * Math.cos(t * 2);
    ctx.save();
    ctx.shadowColor = 'rgba(255,245,190,' + glow + ')';
    ctx.shadowBlur = 8;
    sprite(ctx, kind, x, y + TILE / 2, 39);
    ctx.restore();
  },
  enemy(ctx, bear, t) {
    const bob = Math.sin(bear.x / 11 + t) * 1.8;
    drawShadow(ctx, bear.x + bear.w / 2, bear.y + bear.h, 38);
    sprite(ctx, 'bear', bear.x + bear.w / 2, bear.y + bear.h + bob, bear.h + 7, bear.dir > 0);
  },
  finish(ctx, x, y, t, state) {
    sprite(ctx, state === 'done' ? 'supper' : 'camp', x + 16, y, 64);
  },
};

const ESCAPE_TAPS = 3;
const TRAP_TIME = 2.65;

export class Forest extends Game {
  reset() {
    super.reset();
    this.art = forestArt;
    this.trap = null;
    this.searchedCamp = false;
    this.webs = this.def.webCols.map(col => ({
      x: (col + 0.5) * TILE, y: this.groundBelow(col, 9), torn: false,
    }));
    for (const bear of this.enemies) {
      bear.y += bear.h - 50;
      bear.w = 65;
      bear.h = 50;
      bear.home = bear.x;
    }
  }

  // В лесу нужна только кнопка прыжка.
  throwShot() {}

  canFinish() {
    if (Math.abs(this.player.y + this.player.h - this.finishGround) > 36) return false;
    if (this.coins === this.totalCoins) return true;
    this.searchedCamp = true;
    return false;
  }

  step(dt) {
    if (this.state !== 'play') return;
    if (this.trap && input.jumpPressed) {
      this.trap.taps++;
      if (this.trap.taps === ESCAPE_TAPS) {
        this.trap.web.torn = true;
        this.trap = null;
        this.player.invuln = 0.6;
        this.puff(this.player.x, this.player.y + 30, 6);
      }
    }
    super.step(dt);
  }

  updatePlayer(dt) {
    const p = this.player;
    if (this.trap) {
      p.buffer = 0;
      this.trap.time += dt;
      if (this.trap.time >= TRAP_TIME) {
        this.trap = null;
        if(this.shieldUntil>this.time)return;
        if (this.lives > 1) this.lives--;
        this.loseLife('Паучок добрался!');
      }
      return;
    }
    super.updatePlayer(dt);
    if (p.invuln > 0 || this.state !== 'play') return;
    for (const web of this.webs) {
      // Полотно сужается к верхушке; над боковыми веточками можно перепрыгнуть.
      const footDepth = p.y + p.h - (web.y - 48);
      const half = Math.min(26, footDepth * 0.55);
      if (!web.torn && footDepth > 0 && p.y < web.y - 3 &&
          p.x + p.w > web.x - half && p.x < web.x + half) {
        this.trap = { web, taps: 0, time: 0 };
        p.vx = p.vy = p.buffer = 0;
        break;
      }
    }
  }

  updateEnemies(dt) {
    const p = this.player;
    for (const bear of this.enemies) {
      bear.x += bear.dir * 118 * dt;
      if (bear.x < bear.home - TILE * 2) bear.dir = 1;
      if (bear.x > bear.home + TILE * 2) bear.dir = -1;
      if (this.trap || p.invuln > 0 || this.state !== 'play') continue;
      if (p.x + p.w > bear.x + 5 && p.x < bear.x + bear.w - 5 &&
          p.y + p.h > bear.y + 6 && p.y < bear.y + bear.h) {
        this.hurt(p.x + p.w / 2 < bear.x + bear.w / 2 ? -1 : 1);
      }
    }
  }

  updateHint(dt) {
    super.updateHint(dt);
    const px = this.player.x + this.player.w / 2;
    let text;
    if (this.trap) {
      text = 'Жми прыжок!  ' + this.trap.taps + ' / ' + ESCAPE_TAPS;
    } else if (this.searchedCamp && this.coins < this.totalCoins) {
      const left = this.level.coins.filter(c => !c.taken);
      const closest = left.reduce((a, b) => Math.abs(a.x - px) < Math.abs(b.x - px) ? a : b);
      if (px > this.level.finish.x - TILE * 2) text = 'Мало на жарёху! Осталось собрать: ' + left.length + '  ←';
      else if (Math.abs(closest.x - px) < TILE * 2 && closest.y < this.player.y) text = 'Гриб наверху  ↑';
      else text = (closest.x < px ? '←  Ближайший гриб' : 'Ближайший гриб  →');
    } else if (this.coins === this.totalCoins) {
      text = 'Корзинка полна! К костру  →';
    }
    if (text) {
      this.hint = text;
      this.hintAlpha = 1;
    }
  }

  drawObstacles(ctx) {
    for (const web of this.webs) {
      if (!web.torn) sprite(ctx, 'web', web.x, web.y, 54);
    }
    if (this.trap) {
      const { web, time } = this.trap;
      const y = web.y - 90 + Math.min(time / TRAP_TIME, 1) * 63;
      ctx.save();
      ctx.strokeStyle = '#f5e9dd';
      ctx.lineWidth = 1.5;
      ctx.beginPath();
      ctx.moveTo(web.x + 24, web.y - 105);
      ctx.lineTo(web.x + 24, y - 12);
      ctx.stroke();
      ctx.restore();
      sprite(ctx, 'spider', web.x + 24, y, 24);
    }
  }
}
