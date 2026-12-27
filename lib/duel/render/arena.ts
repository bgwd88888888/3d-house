import { FLOOR, HEIGHT, WIDTH, type Duel } from "../state";
import { drawActors } from "./actors";
import { frameDuel } from "./camera";
import { drawEffect, drawShot, drawSkill } from "./effects";
import { drawBanner, drawHud } from "./hud";
import type { ArtSet } from "./loading";
import { disk, type Brush } from "./shapes";

function weather(ctx: Brush, tick: number, stage: number) {
  for (let i = 0; i < 54; i++) {
    const age = tick + 681 * i;
    const x = (age * (0.45 + i%9 * .25)) % (WIDTH+50) - 25;
    const y = age * (0.8 + i%7 * 0.21) % 976 - 285 + Math.sin(age * 0.033)*18;
    ctx.save();
    ctx.globalAlpha = .42 + (i%5)*.1;
    if (stage === 0) {
      ctx.translate(x,y);
      ctx.rotate(age*.036);
      ctx.scale(.45+ i%8*.12,Math.cos(age*.038));
      ctx.fillStyle = i%2 ? "#cd290f" : "#ff881d";
      ctx.beginPath();
      ctx.moveTo(-10,-4);
      ctx.quadraticCurveTo(2,-8,10,5);
      ctx.quadraticCurveTo(-5,6,-10,-4);
      ctx.fill();
    } else {
      disk(ctx,x,y,i%3+1,stage === 1 ? "#f4ffff" : "#fff5a8");
    }
    ctx.restore();
  }
}

export function drawArena(ctx: Brush, game: Duel, art: ArtSet, touch: boolean, reduce: boolean) {
  const height = WIDTH * ctx.canvas.height / ctx.canvas.width;
  const ratio = ctx.canvas.width / WIDTH;
  ctx.setTransform(ratio,0,0,ratio,0,0);
  const [a,b] = game.actors;
  const {zoom, camera, bleed} = frameDuel(a.x, b.x, height, reduce);
  const offset = (height-HEIGHT) * 0.855;
  const shake = reduce ? 0 : game.shake;
  ctx.save();
  ctx.translate(Math.sin(game.tick*41)*shake,Math.cos(game.tick*52)*shake*.51);
  ctx.translate(-camera*.23,0);
  ctx.drawImage(art.background,-18-bleed,-10,WIDTH * (1+(zoom-1)*.23)+36+bleed*2,height+20);
  if (game.effects.some(e => e.kind === "power" && e.age < 24)) {
    ctx.fillStyle = "#100a1cb3";
    ctx.fillRect(0,0,WIDTH*zoom,height);
  }
  ctx.translate(-camera*.77,offset+FLOOR*(1-zoom));
  ctx.scale(zoom,zoom);
  if (!reduce) weather(ctx,game.tick,game.match.stage);
  drawActors(ctx,game,art);
  for (const actor of game.actors) drawSkill(ctx,actor);
  for (const shot of game.shots) drawShot(ctx,shot,game.actors[shot.side].hero);
  for (const e of game.effects) drawEffect(ctx,e,game.actors[e.side]);
  ctx.restore();
  drawHud(ctx,game,art,height,touch);
  drawBanner(ctx,game,art,height);
}
