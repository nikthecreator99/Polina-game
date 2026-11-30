import { Game } from './game.js';
import { IMG } from './assets.js';
import { TILE } from './levels.js';

const floorRow = 10;
const rocks = [5, 11, 12, 17, 23, 28, 29, 34];
const shore = Array(42).fill(' ');
shore[2] = 'P';
shore[38] = 'F';
for (const col of rocks) shore[col] = '#';

export const river = {
  id: 'river', age: 'child', theme: 'river',
  map: [...Array(floorRow - 1).fill(''), shore.join(''), '#'.repeat(42), '#'.repeat(42)],
};

function drawRiver(ctx, theme, cameraX, cameraY, width, height) {
  const im = IMG.river;
  if (!im) return;
  // Anchor the painted gravel to the collision floor, even when the camera follows a jump.
  const floorY = height - 2 * TILE - cameraY;
  const h = Math.max(height, 600);
  const w = h * im.width / im.height;
  const offset = cameraX * .45;
  for (let i = Math.floor(offset / w); i * w < offset + width; i++) {
    const flip = i % 2 !== 0;
    ctx.save();
    ctx.translate(i * w - offset + (flip ? w : 0), floorY - h * .85);
    ctx.scale(flip ? -1 : 1, 1);
    ctx.drawImage(im, 0, 0, w + 1, h);
    // Continue the gravel through the small area below the illustration at wide aspect ratios.
    ctx.drawImage(im, 0, im.height - 20, im.width, 20, 0, h - 1, w + 1, TILE * 2);
    ctx.restore();
  }
}

export class River extends Game {
  reset() {
    super.reset();
    this.ride = null;
    this.rideDistance = (this.level.finish.x - this.level.start.x * TILE) / 2;
    this.fish = [8, 20, 31].map(col => ({
      x: col * TILE, home: col * TILE, y: floorRow * TILE - 74, dir: 1, rest: 0,
    }));
    this.art = {
      background: drawRiver,
      terrain(ctx) {
        if (!IMG.pebble) return;
        for (const col of rocks) {
          ctx.drawImage(IMG.pebble, col * TILE - 3, (floorRow - 1) * TILE, TILE + 6, TILE + 2);
        }
      },
      finish(ctx, x, y) { if (IMG.sign) ctx.drawImage(IMG.sign, x - 20, y - 58, 42, 58); },
    };
  }

  updatePlayer(dt) {
    const p = this.player;
    for (const f of this.fish) {
      if (f === this.ride) continue;
      f.rest = Math.max(0, f.rest - dt);
      f.x += f.dir * 86 * dt;
      if (Math.abs(f.x - f.home) > 82) f.dir = f.x > f.home ? -1 : 1;
    }
    if (this.ride) {
      const f = this.ride;
      f.x = Math.min(f.end, f.x + 440 * dt);
      p.x = f.x + 22;
      p.y = f.y - p.h;
      p.facing = 1;
      if (p.buffer <= 0 && f.x < f.end) {
        p.invuln = Math.max(0, p.invuln - dt);
        p.throwCd -= dt;
        p.throwAnim = Math.max(0, p.throwAnim - dt);
        return;
      }
      this.ride = null;
      f.rest = 1.2;
      f.home = f.x;
      f.dir = -1;
      p.vy = p.buffer > 0 ? -860 : -190;
      p.buffer = 0;
      p.invuln = Math.max(p.invuln, .45);
    }
    const feet = p.y + p.h;
    super.updatePlayer(dt);
    if (this.state !== 'play') return;
    for (const f of this.fish) {
      if (f.rest || p.x + p.w < f.x || p.x > f.x + 78) continue;
      if (feet <= f.y + 4 && p.y + p.h >= f.y && p.vy >= 0) {
        this.ride = f;
        f.end = Math.min(f.x + this.rideDistance, this.level.finish.x);
        f.dir = 1;
        p.y = f.y - p.h;
        p.vx = p.vy = p.buffer = 0;
        p.onGround = false;
        break;
      }
      if (p.invuln <= 0 && p.y < f.y + 23 && p.y + p.h > f.y + 4) this.hurt(p.x < f.x ? -1 : 1);
    }
  }

  drawObstacles(ctx) {
    if (!IMG.pike) return;
    for (const f of this.fish) {
      ctx.save();
      ctx.translate(f.x + (f.dir < 0 ? 82 : 0), f.y);
      ctx.scale(f.dir, 1);
      ctx.drawImage(IMG.pike, 0, 0, 82, 28);
      ctx.restore();
    }
  }
}
