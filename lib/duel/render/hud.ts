import { controls, keyName } from "../input";
import { player, type Side } from "../roster";
import { COOLDOWN, WIDTH, type Actor, type Duel } from "../state";
import type { ArtSet } from "./loading";
import { readiness } from "./readiness";
import { bloom, disk, lettering, polygon, type Brush, TAU } from "./shapes";

const paper = "#fff0d5";
const ink = "#170f15e8";
const gold = "#f0c681";
const labels = ["#ff7d50","#77dffe"];
const bold = "Arial Black, Arial";

function face(ctx: Brush, image: HTMLImageElement, tint: string) {
  ctx.save();
  disk(ctx,65,62,49,ink);
  disk(ctx,65,62,46,tint);
  ctx.beginPath();
  ctx.arc(65,62,43,0,TAU);
  ctx.clip();
  ctx.drawImage(image,495,135,655,655,22,19,86,86);
  ctx.restore();
}

function vitality(ctx: Brush, a: Actor) {
  const color = a.side ? "#0da7e3" : "#ee4225";
  polygon(ctx,[77,49,586,49,570,79,76,79],gold);
  polygon(ctx,[77,51,582,51,568,77,76,77],ink);
  ctx.save();
  polygon(ctx,[107,54,576,54,565,74,107,74], "#443133");
  ctx.clip();
  ctx.fillStyle = paper;
  ctx.fillRect(107,54,4.69 * a.trailHp,20);
  const g = ctx.createLinearGradient(0,54,0,74);
  g.addColorStop(0,labels[a.side]);
  g.addColorStop(.3,color);
  g.addColorStop(1,a.side ? "#125385" : "#a91212");
  ctx.fillStyle = g;
  ctx.fillRect(107,54,4.69 * a.hp,20);
  ctx.restore();
  polygon(ctx,[101,83,558,83,554,89,101,89],ink);
  ctx.fillStyle = "#e6ce91";
  ctx.fillRect(106,84,4.48 * a.poise,4);
}

function gauge(ctx: Brush, a: Actor) {
  const full = a.energy >= 100;
  polygon(ctx,[26,0,432,0,415,26,26,26],ink);
  polygon(ctx,[26,0,432,0,430,2,26,2],gold);
  ctx.fillStyle = full ? "#ffe698" : "#eda43a";
  ctx.fillRect(58,6,a.energy*3.58,14);
  for (let x = 1; x <= 3; x++) polygon(ctx,[58+89.5*x,4,61+89.5*x,4,55+89.5*x,22,52+89.5*x,22],ink);
  if (full) bloom(ctx,69,11,64,"#ffab2780");
  disk(ctx,46,9,26,full ? paper : gold);
  disk(ctx,46,9,24,full ? "#db3912" : "#2a1914");
  if (a.cooldown) {
    ctx.save();
    ctx.translate(46,-42);
    ctx.strokeStyle = "#875d42";
    ctx.lineWidth = 4;
    ctx.beginPath();
    ctx.arc(0,0,16,0,TAU);
    ctx.stroke();
    ctx.beginPath();
    ctx.strokeStyle = gold;
    ctx.arc(0,0,16,-Math.PI/2,TAU*(1-a.cooldown/COOLDOWN)-Math.PI/2);
    ctx.stroke();
    ctx.restore();
  }
}

function panel(ctx: Brush, game: Duel, art: ArtSet, side: Side, height: number, touch: boolean) {
  const a = game.actors[side];
  const x = (v: number) => side ? WIDTH-v : v;
  const align = side ? "right" : "left";
  const y = height - 39;
  const cpu = Boolean(side && game.match.mode === "solo");
  ctx.save();
  if (side) {ctx.translate(WIDTH,0);ctx.scale(-1,1);}
  vitality(ctx,a);
  face(ctx,art.faces[side],labels[side]);
  for (let i = 0; i < 2; i++) {
    const dx = 518 + i*34;
    polygon(ctx,[dx,17,dx+12,29,dx,41,dx-12,29],gold);
    polygon(ctx,[dx,20,dx+9,29,dx,38,dx-9,29],game.scores[side] > i ? "#ffeab5" : ink);
  }
  ctx.translate(0,y);
  gauge(ctx,a);
  ctx.restore();

  ctx.save();
  ctx.shadowColor = "#0e0907";
  ctx.shadowBlur = 5;
  const narrow = touch && height > 800;
  lettering(ctx,player(side,game.match.mode),x(124),32,narrow ? 30 : 21,labels[side],bold,align);
  lettering(ctx,a.hero.name,x((cpu ? 188 : 166) + (narrow ? 24 : 0)),31,narrow ? 43 : 37,paper,"DuelBrush",align);
  lettering(ctx,Math.ceil(a.hp).toString(),x(475),33,narrow ? 31 : 22,paper,bold);
  lettering(ctx,"怒",x(46),y+9,29);
  const keys = controls[side];
  const keyboard = !touch && !cpu;
  const hints = keyboard ? keyName(keys.skill)+"  " : "";
  const ult = keyboard ? keyName(keys.ultimate)+"  " : "";
  const {cooldown, charged} = readiness(a);
  if (cooldown) lettering(ctx,String(cooldown),x(46),y-41,22,paper,bold);
  const size = keyboard ? 20 : narrow ? 34 : 23;
  if (keyboard) lettering(ctx,keyName(keys.strike)+"  攻击",x(74),y-38,20,paper,"DuelBrush",align);
  lettering(ctx,hints+a.hero.skill,x(keyboard ? 167 : 74),y-38,size,cooldown ? "#c4b49b" : paper,"DuelBrush",align);
  lettering(ctx,ult+a.hero.ultimate,x(keyboard ? 282 : 241),y-38,size,charged ? "#ffe684" : "#e3d8cb","DuelBrush",align);
  if (a.streak >= 2) {
    lettering(ctx,String(a.streak),x(92),180,68,"#ffe7a1",bold);
    lettering(ctx,"连击",x(169),188,34);
  }
  if (a.motion === "skill") lettering(ctx,a.hero.skill,x(236),131,35,a.hero.color);
  ctx.restore();
}

export function drawHud(ctx: Brush, game: Duel, art: ArtSet, height: number, touch: boolean) {
  const g = ctx.createLinearGradient(0,0,0,height);
  g.addColorStop(0, "#08070be0");
  g.addColorStop(.22, "#120d1200");
  g.addColorStop(.80, "#00000000");
  g.addColorStop(1, "#09070ceb");
  ctx.fillStyle = g;
  ctx.fillRect(0,0,WIDTH,height);
  panel(ctx,game,art,0,height,touch);
  panel(ctx,game,art,1,height,touch);
  polygon(ctx,[578,0,702,0,689,76,640,107,591,76],gold);
  polygon(ctx,[580,0,700,0,687,74,640,104,593,74],ink);
  const time = Math.ceil(game.remaining / 60);
  lettering(ctx,String(time).padStart(2,"0"),640,43,52,time < 11 ? "#ff654b" : paper,bold);
  lettering(ctx,"第 " + game.round + " 局",640,80,18,gold,"DuelBrush");
}

export function drawBanner(ctx: Brush, game: Duel, art: ArtSet, height: number) {
  const t = game.phaseTime;
  const power = game.effects.find(e => e.kind === "power" && e.age < 24);
  if (power) {
    const {side,age} = power;
    ctx.save();
    ctx.globalAlpha = Math.min(1, age/4, (24-age)/6);
    ctx.translate(640,height*.36);
    if (side) ctx.scale(-1,1);
    polygon(ctx,[-640,-75,550,-99,410,53,-640,92],ink);
    ctx.save();
    ctx.clip();
    ctx.drawImage(art.faces[side],0,315,1254,275,-650,-105,980,215);
    ctx.restore();
    if (side) ctx.scale(-1,1);
    ctx.shadowColor = "#0f0808";
    ctx.shadowBlur = 7;
    lettering(ctx,game.actors[side].hero.ultimate,side ? -240 : 240,-7,84,paper);
    ctx.restore();
    return;
  }
  let message = "";
  if (game.phase === "intro") message = t < 66 ? "第" + (["","一","二","三","四","五"][game.round] ?? game.round) + "局" : "开战";
  if (game.phase === "finish") message = game.winner === null ? "平局" : game.actors[game.winner].hero.name + "胜";
  if (!message) return;
  ctx.save();
  ctx.translate(640,height * .42);
  const age = game.phase === "intro" && t >= 66 ? t-66 : t;
  const scale = 1 + 0.45 * Math.max(0,1-age/9) ** 2;
  ctx.scale(scale,scale);
  ctx.globalAlpha = Math.min(1,(age+1)/6);
  polygon(ctx,[-242,-36,221,-73,188,-47,263,-55,196,-8,214,33,-216,69,-180,43,-254,51,-191,-8], "#110b0dd6");
  ctx.rotate(-.065);
  lettering(ctx,message,0,0,86,message === "开战" ? "#ff643b" : "#ffe6ae");
  ctx.restore();
}
