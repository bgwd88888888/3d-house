import type { Battle } from "../battle/battle";
import { clamp, finalWave, waveNames, type Cue } from "../battle/rules";
import { sights, flanks } from "./sights";

const gold = "#ffd891", white = "#fcfaf2", red = "#ff825f", faded = "#e0e3dc";
const labels = {rifle: "击倒", grenade: "手榴弹", strike: "空中支援", ally: "战友击倒"};
const two = (n: number) => String(n).padStart(2, "0");

export function createHud(canvas: HTMLCanvasElement) {
  const c = canvas.getContext("2d")!;
  let hit = 0, hurt = 0, side = 0, notice = "", until = 0, kill = false;
  let wave = 0, scoreText = "", points = 0, reward = 0;
  let width = 0, height = 0;
  const touch = matchMedia("(pointer:coarse)").matches;
  function resize() {
    const pixel = Math.min(2, devicePixelRatio);
    const ui = clamp(Math.min(innerWidth / 1110, innerHeight / 700), innerWidth < 500 ? .70 : .78, 1.45);
    width = innerWidth / ui;
    height = innerHeight / ui;
    canvas.width = innerWidth * pixel;
    canvas.height = innerHeight * pixel;
    c.setTransform(pixel * ui, 0, 0, pixel * ui, 0, 0);
  }

  function text(label: string, x: number, y: number, size = 15, color = white, align: CanvasTextAlign = "left", weight = 600) {
    c.fillStyle = color;
    c.font = weight + " " + size + "px Arial, 'PingFang SC', 'Microsoft YaHei', sans-serif";
    c.textAlign = align;
    c.fillText(label, x, y);
  }

  function bar(x: number, y: number, length: number, ratio: number, tint: string) {
    c.fillStyle = "#212426ac";
    c.fillRect(x, y, length, 4);
    c.fillStyle = tint;
    c.fillRect(x, y, length * ratio, 4);
  }

  function cue(e: Cue) {
    if (e.type === "hit") {
      if (e.via !== "ally") { hit = .23; kill = e.kill; }
      if (e.kill) {
        points = reward > .65 ? points + e.score : e.score;
        scoreText = e.head ? "精准爆头" : labels[e.via];
        reward = 1.1;
      }
    }
    if (e.type === "wave") wave = 2.6;
    if (e.type === "hurt") { hurt = .65; side = e.side; }
    if (e.type === "breach") { notice = "敌军突破    防线 −20"; until = 1.8; }
    if (e.type === "air") { notice = "已标定目标    空袭即将抵达"; until = 2; }
  }

  function draw(game: Battle, dt: number, fps: number) {
    hit -= dt; hurt -= dt; reward -= dt; wave -= dt; until -= dt;
    const w = width, h = height, mid = w / 2, narrow = w < 760;
    const margin = narrow ? 16 : 32;
    const bottom = h - (narrow ? 23 : 37);
    const left = margin, right = w - margin;
    c.clearRect(0, 0, w, h);
    sights(c, game, w, h, hit, kill);
    if (hurt > 0 || game.hp <= 30) {
      const v = c.createRadialGradient(mid, h / 2, h * .16, mid, h / 2, w * .59);
      v.addColorStop(0, "transparent"); v.addColorStop(1, "#aa1703");
      c.globalAlpha = Math.max(hurt, game.hp <= 30 ? .25 + Math.cos(game.time * 4) * .08 : 0);
      c.fillStyle = v; c.fillRect(0, 0, w, h);
      if (hurt > 0) {
        c.strokeStyle = "#ff3a12"; c.lineWidth = 4;
        c.beginPath(); c.arc(mid, h / 2, 82, side > 0 ? -.6 : 2.54, side > 0 ? .6 : 3.74); c.stroke();
      }
      c.globalAlpha = 1;
    }
    c.shadowColor = "#000e"; c.shadowOffsetY = 1; c.shadowBlur = 4;
    flanks(c, game, w, h);
    const total = game.options.mode === "campaign" ? two(finalWave) : "∞";
    text("第 " + two(game.wave) + " / " + total + " 波", left, 42, 22);
    text("剩余  " + game.remaining + "     战友  " + game.allies.length, left, 67, 15, gold);
    text("击倒  " + game.kills + "      " + game.score + " 分", right - 54, 44, 16, white, "right");
    if (fps) text(fps + " FPS", right - 54, 65, 13, faded, "right");
    if (!narrow) {
      c.save();
      c.globalAlpha = .9;
      for (let i = -90; i <= 90; i += 5) {
        const delta = i - game.yaw * 180 / Math.PI;
        if (Math.abs(delta) > 32) continue;
        const x = mid + delta * 5.3;
        c.fillStyle = faded; c.fillRect(x, 29, 1, i % 15 ? 4 : 9);
        if (i % 15 === 0) text(i === 0 ? "北" : String((i + 360) % 360), x, 53, 12, white, "center");
      }
      c.fillStyle = gold; c.fillRect(mid - 1, 23, 2, 13);
      c.restore();
    }
    const barLength = narrow ? 134 : 182;
    text("生命", left, bottom - 43, 15);
    text(String(Math.ceil(game.hp)), left + barLength, bottom - 43, 21, game.hp < 31 ? red : white, "right");
    bar(left, bottom - 34, barLength, game.hp / 100, game.hp < 31 ? red : white);
    text("防线", left, bottom - 6, 15, gold);
    text(String(game.line), left + barLength, bottom - 6, 18, gold, "right");
    bar(left, bottom + 3, barLength, game.line / 100, gold);
    const ammo = game.ammo < 10 ? "0" + game.ammo : String(game.ammo);
    text(ammo, right - 54, bottom - 18, 46, game.ammo < 3 ? red : white, "right", 700);
    text("/  ∞", right, bottom - 20, 24, faded, "right");
    text(game.gun.model + "  " + game.gun.name + "   [" + (game.weapon + 1) + "]", right, bottom + 6, 15, white, "right");
    const air = game.air > 0 ? Math.ceil(game.air) + " s" : "就绪";
    const row = narrow ? bottom - 18 : bottom;
    text((touch ? "" : "[G]  ") + "手榴弹 ×" + game.grenades, mid, row - 23, 15, game.grenades ? white : faded, "center");
    text((touch ? "" : "[F]  ") + "空袭  " + air, mid, row + 2, 15, game.air ? faded : gold, "center");
    if (game.phase === "resupply") {
      text("第 " + game.wave + " 波守住了", mid, 97, 24, gold, "center");
      text(Math.ceil(game.countdown) + " 秒后补给并迎战", mid, 126, 16, white, "center");
    } else if (until > 0) text(notice, mid, 97, 19, notice.includes("突破") ? red : gold, "center");
    else if (wave > 0) {
      c.globalAlpha = clamp(wave * 2.5);
      text("第 " + two(game.wave) + " 波   ·   " + waveNames[(game.wave - 1) % waveNames.length], mid, 98, 21, white, "center");
      c.globalAlpha = 1;
    }
    if (reward > 0) {
      c.globalAlpha = clamp(reward * 3);
      text(scoreText + "   +" + points, mid, h / 2 + 57, 16, gold, "center");
      c.globalAlpha = 1;
    }
    if (game.reload) {
      text("换弹中", mid, h / 2 + 84, 15, white, "center");
      bar(mid - 39, h / 2 + 92, 78, game.reload, gold);
    } else if (game.cover > .6) text(game.hp < 100 ? "掩护中  ·  恢复生命" : "掩护中", mid, h / 2 + 87, 16, white, "center");
    else if (game.time < 9 && !touch && !narrow && game.aim < .1) {
      text("左键 开火    右键 瞄准    1 / 2 / 3 切枪    R 换弹    按住空格 掩护", mid, h - 100, 14, white, "center");
    }
    c.shadowBlur = c.shadowOffsetY = 0;
  }
  resize();
  return {resize, cue, draw, reset() { hit = hurt = wave = reward = until = 0; }};
}
