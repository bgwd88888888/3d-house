import type { Fighter } from "../roster";
import { drawFinisher } from "./finisher";
import { activeCounter, FLOOR, type Actor, type Effect, type Shot } from "../state";
import { bloom, disk, lettering, polygon, TAU, type Brush } from "./shapes";

function sparks(ctx: Brush, t: number, color: string, radius: number, count: number, upward = false) {
  ctx.save();
  ctx.globalCompositeOperation = "lighter";
  const r = radius * (1 - (1 - t) ** 3);
  for (let i = 0; i < count; i++) {
    const angle = i * 2.399;
    const distance = r * (0.4 + Math.cos(i * 9) * 0.48 + 0.23);
    const x = Math.cos(angle) * distance;
    const y = (upward ? -Math.abs(Math.sin(angle)) : Math.sin(angle)) * distance + 52 * t * t;
    ctx.save();
    ctx.translate(x, y);
    ctx.rotate(Math.atan2(y, x));
    polygon(ctx, [0, -1.6, 6, 0, -27 * (1 - t), 1.7], i % 3 ? color : "#fff6a7");
    ctx.restore();
  }
  ctx.restore();
}

function arc(ctx: Brush, size: number, color: string, progress: number) {
  ctx.save();
  ctx.scale(size, size);
  ctx.rotate(-0.74 + progress * 1.43);
  ctx.beginPath();
  ctx.moveTo(-0.15, -0.64);
  ctx.bezierCurveTo(1.2,-0.82,1.35,0.08,0.04,0.4);
  ctx.bezierCurveTo(1.05,0.03,1.06,-0.6,-0.15,-0.64);
  const g = ctx.createLinearGradient(0, -0.6, 0.43, 0.45);
  g.addColorStop(0,color+"11");
  g.addColorStop(0.34,color);
  g.addColorStop(0.74,"#fffbe8");
  g.addColorStop(1,color+"00");
  ctx.fillStyle = g;
  ctx.fill();
  ctx.scale(1.04,1.07);
  ctx.globalAlpha *= 0.5;
  ctx.fill();
  ctx.restore();
}

function shield(ctx: Brush, color: string, t: number) {
  ctx.save();
  ctx.scale(0.42, 1);
  ctx.rotate(t * 2);
  bloom(ctx, 0, 0, 132, color+"80");
  for (let i = 0; i < 16; i++) {
    ctx.rotate(Math.PI / 8);
    polygon(ctx, [0,-77,5,-84,0,-111,-5,-84], color);
  }
  ctx.lineWidth = 4;
  ctx.strokeStyle = "#fffeeb";
  ctx.beginPath();
  ctx.arc(0,0,95,0,TAU);
  ctx.stroke();
  ctx.restore();
}

export function drawEffect(ctx: Brush, effect: Effect, actor: Actor) {
  const {kind, x, y, color, age, life, facing} = effect;
  const t = age / life;
  ctx.save();
  ctx.translate(x, FLOOR - y);
  ctx.globalAlpha = Math.min(1, (1 - t) * 1.7);
  if (kind === "hit" || kind === "burst") {
    const size = kind === "hit" ? 135 : 236;
    bloom(ctx, 0, 0, size * (1 - t), color);
    sparks(ctx,t,"#ff9e37", size * 1.24, 25);
    ctx.globalCompositeOperation = "lighter";
    for (let i = 0; i < 5; i++) {
      ctx.rotate(2.82);
      const length = size * (1.1 - t);
      polygon(ctx, [-length,0,0,-6,length,0,0,6], i % 2 ? "#ffcf6c" : "#ffffff");
    }
    disk(ctx,0,0,21*(1-t),"#ffffff");
  } else if (kind === "dust") {
    ctx.scale(1,0.38);
    sparks(ctx,t,"#f0c999",124,16,true);
    bloom(ctx,0,-20,116,"#d7b59b56");
  } else if (kind === "swing") {
    ctx.scale(facing, actor.chain === 3 ? -1 : 1);
    ctx.translate(0, actor.chain === 2 ? 48 : 0);
    arc(ctx,actor.hero.reach + 18,color,t);
  } else if (kind === "shield" || kind === "parry" || kind === "break") {
    const hue = kind === "break" ? "#ff7f54" : "#fff4b9";
    shield(ctx, hue, t);
    sparks(ctx,t,hue,126,16);
    if (kind !== "shield") {
      ctx.shadowBlur = 6;
      ctx.shadowColor = "#351515";
      lettering(ctx,kind === "parry" ? "招架" : "破防",0,-129-38*t,40,hue);
    }
  } else if (kind === "cast" || kind === "power" || kind === "ready") {
    sparks(ctx,1-t,color,180,20);
    if (kind === "ready") {
      ctx.shadowBlur = 8;
      ctx.shadowColor = "#251a0a";
      lettering(ctx,"怒气已满", 0,-132-35*t,32,"#fff0a7");
    }
  }
  ctx.restore();
}

export function drawSkill(ctx: Brush, a: Actor) {
  ctx.save();
  ctx.translate(a.x,FLOOR-a.y-98);
  ctx.scale(a.facing,1);
  const {color,art} = a.hero;
  if (a.chill) {
    bloom(ctx,0,0,150,"#8ee9ff99");
    for (let n = -2; n <= 2; n++) {
      const x = n * 32;
      polygon(ctx, [x-22,93,x-24,-39,x*1.4,-135+n*n*22,x+22,-20,x+19,87], "#82edff97");
      polygon(ctx, [x-24,-39,x*1.4,-135+n*n*22,x,45], "#e0ffffb0");
    }
  }
  if (activeCounter(a) || a.motion === "guard") {
    ctx.globalAlpha = activeCounter(a) ? .92 : .42;
    ctx.translate(75,4);
    shield(ctx,activeCounter(a) ? color : "#fae9b9",a.age/45);
  } else if (a.motion === "skill" && a.age >= 5 && a.age < 27) {
    const t = (a.age - 5) / 22;
    ctx.globalAlpha = Math.min(1,(1 - t) * 2);
    if (art === "pull") {
      for (let x = 60; x < Math.sin(t * Math.PI) * 505; x += 19) {
        ctx.beginPath();
        ctx.ellipse(x, 9*Math.sin(x/70), 14, 6 + 3*Math.sin(x), 0, 0, TAU);
        ctx.lineWidth = 5;
        ctx.strokeStyle = "#242235";
        ctx.stroke();
        ctx.lineWidth = 2;
        ctx.strokeStyle = "#f2f4eb";
        ctx.stroke();
      }
    } else if (art === "quake") {
      if (a.age >= 16) {
        ctx.translate(0,98);
        const reach = (a.age-15) * 47;
        for (let x = 18; x < Math.min(352,reach); x += 26) {
          const top = 86 + 40*Math.sin(x);
          polygon(ctx, [x,0,x+24,-top,x+36,-top*.7,x+29,0], "#632e1c");
          polygon(ctx, [x,0,x+24,-top,x+14,-11], color);
        }
      }
    } else if (art === "rush" || art === "upper" || art === "blink") {
      ctx.scale(1,art === "upper" ? -1 : 1);
      arc(ctx,244,color,t);
      ctx.globalCompositeOperation = "lighter";
      ctx.rotate(0.3);
      arc(ctx,219,color,t);
    }
  }
  ctx.restore();
}

function lightning(ctx: Brush, s: Shot, color: string) {
  if (s.delay) {
    ctx.translate(0,155);
    bloom(ctx,0,-13,115,color+"b0");
    ctx.scale(1,0.13);
    disk(ctx,0,0,109,"#fffbdebd");
    disk(ctx,0,0,109*(1-s.delay/26),color);
    return;
  }
  ctx.strokeStyle = "#f6f5ff";
  ctx.shadowBlur = 24;
  ctx.shadowColor = color;
  for (let i = 0; i < 3; i++) {
    ctx.beginPath();
    ctx.moveTo(0,155);
    for (let y = 100; y > -760; y -= 48) ctx.lineTo(Math.sin(s.age*11+y*13+i*2)*53,y);
    ctx.lineWidth = i === 0 ? 16 : 6;
    ctx.stroke();
  }
}

export function drawShot(ctx: Brush, s: Shot, hero: Fighter) {
  const {color} = hero;
  ctx.save();
  ctx.translate(s.x,FLOOR-s.y);
  ctx.scale(Math.sign(s.vx) || 1,1);
  if (s.kind === "bolt") lightning(ctx,s,color);
  else if (s.kind === "bloom") {
    ctx.rotate(s.age * 0.05);
    ctx.scale(1,0.65);
    bloom(ctx,0,0,120,color+"d0");
    for (let i = 0; i < 9; i++) {
      ctx.rotate(TAU/9);
      ctx.beginPath();
      ctx.ellipse(50,0,39,12,0.28,0,TAU);
      ctx.fillStyle = i % 2 ? "#ffd5ef" : color;
      ctx.fill();
    }
  } else {
    const power = s.kind === "ultimate";
    bloom(ctx,0,0,power ? 180 : 76,color);
    if (power) drawFinisher(ctx, hero, s.age);
    if (s.kind === "ice") {
      polygon(ctx, [-151,0,-28,-13,56,0,-29,13], "#e7ffff");
      polygon(ctx, [-98,0,28,0,-34,10], color);
    } else {
      if (power) ctx.scale(1.65,1.65);
      ctx.translate(-84,0);
      arc(ctx,162,color,.66);
      ctx.translate(30,0);
      arc(ctx,124,"#f4ffff",.79);
      sparks(ctx,0.2+s.age%10/15,color,125,12);
    }
  }
  ctx.restore();
}
