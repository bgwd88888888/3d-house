import { player } from "../roster";
import { activeCounter, FLOOR, type Actor, type Duel } from "../state";
import { drawFocus } from "./finisher";
import { frames } from "./frames";
import type { ArtSet } from "./loading";
import { bloom, lettering, polygon, type Brush } from "./shapes";

const heights = [247, 241, 229, 258, 244, 260, 235, 259, 239, 243];

export function pose(a: Actor) {
  const {age, hero} = a;
  switch (a.motion) {
    case "idle": return 0;
    case "run": return [1, 2, 1, 0][Math.floor(age / 5) % 4];
    case "jump": return 3;
    case "guard": return 4;
    case "hurt": return 5;
    case "dash": return 2;
    case "down": return age < 11 ? 5 : 11;
    case "strike": {
      const start = a.chain === 3 ? 10 : 6;
      if (age < start) return age < 2 ? 1 : 6;
      if (age < start + 10) return a.chain + 6;
      return age < start + 13 ? 10 : 1;
    }
    case "ultimate": return age < 8 ? 4 : age < 24 ? 6 : age < 32 ? 9 : 10;
    case "skill":
      if (hero.art === "counter") return activeCounter(a) ? 4 : 1;
      if (age < 5) return 6;
      if (hero.art === "rush" || hero.art === "blink") return age < 9 ? 2 : age < 21 ? 8 : 7;
      if (hero.art === "quake") return age < 17 ? 6 : 8;
      if (hero.art === "upper") return age < 7 ? 4 : age < 22 ? 9 : 3;
      return age < 10 ? 9 : 10;
  }
}

function shadow(ctx: Brush, a: Actor) {
  ctx.save();
  ctx.translate(a.x, FLOOR);
  if (a.energy >= 100 && a.motion !== "down") drawFocus(ctx, a.age / 50, a.hero.color);
  ctx.scale(1, 0.16);
  const fade = 1 - a.y / 340;
  ctx.globalAlpha = fade;
  bloom(ctx, 0, 0, 178, "#0e0711f8");
  bloom(ctx, 0, 0, 110, "#050205a8");
  ctx.restore();
}

function marker(ctx: Brush, game: Duel, a: Actor, y: number) {
  const label = player(a.side, game.match.mode);
  const tint = a.side === 0 ? "#eb3f24" : "#158ac1";
  const w = label === "CPU" ? 26 : 19;
  polygon(ctx, [a.x - w - 3,y-13,a.x+w+3,y-13,a.x+w-2,y+10,a.x+6,y+10,a.x,y+17,a.x-6,y+10,a.x-w-2,y+10], "#120f15bc");
  polygon(ctx, [a.x-w,y-12,a.x+w,y-12,a.x+w-4,y+8,a.x+5,y+8,a.x,y+14,a.x-5,y+8,a.x-w+4,y+8],tint);
  lettering(ctx, label, a.x, y, 15, "#fff", "Arial Black, Arial");
}

export function drawActors(ctx: Brush, game: Duel, art: ArtSet) {
  const mirrored = game.match.picks[0] === game.match.picks[1];
  for (const a of game.actors) shadow(ctx, a);
  const [first, second] = game.actors;
  const order = first.motion === "hurt" || second.motion !== "hurt" && !first.y ? [first, second] : [second, first];
  for (const a of order) {
    const id = game.match.picks[a.side];
    const sheet = art.sheets[a.side];
    const frame = pose(a);
    const [sx, sy, w, h, pivot] = frames[id][frame];
    const scale = heights[id] / frames[id][0][3];
    const stride = a.motion === "run" ? 8 * Math.abs(Math.sin(a.age * Math.PI / 10)) : 0;
    const py = FLOOR - a.y - stride;
    ctx.save();
    ctx.translate(a.x, py);
    ctx.scale(a.facing * scale, scale);
    if (a.y < 35) {
      ctx.save();
      ctx.scale(1, -0.35);
      ctx.globalAlpha = 0.17 * (1 - a.y / 35);
      ctx.drawImage(sheet, sx, sy, w, h, -pivot, -h - a.y * 4, w, h);
      ctx.restore();
    }
    if (a.motion === "dash" || Math.abs(a.vx) > 15 && a.motion === "skill") {
      for (let i = 3; i > 0; i--) {
        ctx.globalAlpha = 0.26 / i;
        ctx.drawImage(sheet, sx, sy, w, h, -pivot - a.facing * a.vx * i * 1.4, -h, w, h);
      }
      ctx.globalAlpha = 1;
    }
    if (mirrored && a.side) ctx.filter = "hue-rotate(155deg)";
    if (a.chill) ctx.filter = "brightness(1.4) saturate(0.45)";
    if (a.flash > 6) ctx.filter = "brightness(2.2)";
    if (a.motion === "skill" && a.hero.art === "blink" && a.age < 10) ctx.globalAlpha = 0.28;
    ctx.drawImage(sheet, sx, sy, w, h, -pivot, -h + 2, w, h);
    ctx.restore();
    if (a.motion !== "down") marker(ctx, game, a, py - heights[id] - 27);
  }
}
