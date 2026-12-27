import type { Fighter } from "../roster";
import { bloom, disk, polygon, TAU, type Brush } from "./shapes";

function blade(ctx: Brush, length: number, color: string) {
  polygon(ctx, [0,-3,length*.8,-9,length,0,length*.78,9,0,3],color);
  polygon(ctx, [0,0,length*.8,-8,length,0],"#fff6dd");
  polygon(ctx, [-33,-2,5,-4,5,5,-33,2], "#f2b858");
  polygon(ctx, [0,-16,9,0,0,16,-3,0],"#fff3c3");
}

// Each ultimate travels with the same hit volume. These motifs live entirely in the visual trail.
export function drawFinisher(ctx: Brush, hero: Fighter, age: number) {
  const {art,color} = hero;
  ctx.save();
  ctx.globalCompositeOperation = "lighter";
  ctx.translate(-42,0);
  const wave = Math.sin(age*.28);
  if (art === "rush" || art === "gale") {
    for (let i = 0; i < 8; i++) {
      const y = 117*Math.sin(age*.22+i*1.3);
      const length = 234+i*26;
      ctx.beginPath();
      ctx.moveTo(103,0);
      ctx.bezierCurveTo(-50,y*1.8,-133,-y,-length,y+54*wave);
      ctx.bezierCurveTo(-155,-y,-70,y*1.4,103,0);
      ctx.fillStyle = color + "ab";
      ctx.fill();
    }
  } else if (art === "bolt") {
    ctx.strokeStyle = color;
    for (let j = 1; j < 6; j++) {
      ctx.beginPath();
      ctx.lineWidth = j + 1;
      ctx.moveTo(95,0);
      for (let n = 0; n < 11; n++) ctx.lineTo(50-n*39, Math.sin(age*9+n*28+j)*j*19);
      ctx.stroke();
    }
  } else if (art === "quake" || art === "upper") {
    for (let n = 0; n < 4; n++) {
      ctx.save();
      ctx.translate(-67*n,0);
      ctx.scale(.26,1);
      ctx.lineWidth = 5;
      ctx.strokeStyle = color;
      ctx.beginPath();
      ctx.arc(0,0,99+Math.sin(n+age*.32)*32,0,TAU);
      ctx.stroke();
      ctx.restore();
    }
  } else if (art === "bloom" || art === "pull") {
    for (let i = 0; i < 21; i++) {
      ctx.save();
      const phase = i*.92 + age*.14;
      ctx.translate(-i*14,90*Math.sin(phase));
      ctx.rotate(phase);
      ctx.fillStyle = color;
      ctx.strokeStyle = "#a2d8ff";
      ctx.lineWidth = 4;
      ctx.beginPath();
      ctx.ellipse(0,0,20,10,0,0,TAU);
      if (art === "bloom") ctx.fill();
      else ctx.stroke();
      ctx.restore();
    }
  } else {
    for (let i = -2; i <= 2; i++) {
      ctx.save();
      ctx.translate(-204-Math.abs(i)*54+wave*42,i*50);
      ctx.rotate(-i*.13);
      blade(ctx,art === "blink" ? 97 : 171,color);
      ctx.restore();
    }
  }
  ctx.restore();
}

export function drawFocus(ctx: Brush, angle: number, color: string) {
  ctx.save();
  ctx.scale(1,.17);
  ctx.rotate(angle);
  bloom(ctx,0,0,168,color+"90");
  for (let i = 0; i < 18; i++) {
    ctx.rotate(TAU/18);
    disk(ctx,0,-103,3,"#ffde91");
    polygon(ctx, [-2,-112,0,-128,2,-112,0,-108],color);
  }
  ctx.restore();
}
