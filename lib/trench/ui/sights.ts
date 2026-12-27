import type { Battle } from "../battle/battle";

export function sights(c: CanvasRenderingContext2D, game: Battle, width: number, height: number, hit: number, kill: boolean) {
  c.save();
  c.translate(width / 2, height / 2);
  const scoped = game.weapon === 2 && game.aim > .81;
  if (scoped) {
    const r = Math.min(width, height) * .468;
    const vignette = c.createRadialGradient(0, 0, r * .64, 0, 0, r);
    vignette.addColorStop(0, "transparent");
    vignette.addColorStop(.76, "#08101936");
    vignette.addColorStop(.93, "#0b151dc7");
    vignette.addColorStop(1, "#020403");
    c.fillStyle = vignette;
    c.fillRect(-width / 2, -height / 2, width, height);
    c.fillStyle = "#0d0c09";
    c.fillRect(-r, -.6, r * 2, 1.2);
    c.fillRect(-.6, -r, 1.2, 2 * r);
    for (const sign of [-1, 1]) {
      c.fillRect(r * .32 * sign, -2.5, r * .68 * sign, 5);
      for (let i = 1; i < 7; i++) {
        c.fillRect(r * i * .045 * sign, -4, 1.6, 8);
        c.fillRect(-4, r * i * .045 * sign, 8, 1.6);
      }
    }
    c.fillRect(-2.5, r * .32, 5, r * .68);
    c.fillStyle = "#c44520";
    c.beginPath(); c.arc(0, 0, 2, 0, Math.PI * 2); c.fill();
  } else if (game.cover < .5) {
    c.shadowBlur = 2;
    c.shadowColor = "#000";
    const gap = (6 + 11 * game.bloom) * (1 - game.aim * .75);
    c.fillStyle = "#ffffef";
    c.fillRect(-1.2, -1.2, 2.4, 2.4);
    c.globalAlpha = 1 - game.aim * .84;
    for (let i = 0; i < 4; i++) {
      c.fillRect(-.95, gap, 1.9, 7);
      c.rotate(Math.PI / 2);
    }
  }
  if (hit > 0) {
    c.rotate(Math.PI / 4);
    c.fillStyle = kill ? "#ff7e44" : "#fff4e0";
    c.globalAlpha = Math.min(1, hit * 10);
    for (let i = 0; i < 4; i++) {
      c.fillRect(-1.1, 9 + hit * 11, 2.2, kill ? 10 : 7);
      c.rotate(Math.PI / 2);
    }
  }
  c.restore();
}

// Point toward enemies outside the horizontal field of view, including on portrait screens.
export function flanks(c: CanvasRenderingContext2D, game: Battle, width: number, height: number) {
  const half = Math.atan(Math.tan(game.fov * Math.PI / 360) * width / height);
  let left = Infinity, right = Infinity;
  for (const s of game.enemies) {
    if (s.hp <= 0) continue;
    const angle = Math.atan2(s.x - game.eye.x, -s.z) - game.yaw;
    if (angle < -half) left = Math.min(left, -s.z);
    if (angle > half) right = Math.min(right, -s.z);
  }
  function marker(sign: number, distance: number) {
    if (!Number.isFinite(distance)) return;
    c.save();
    c.translate(width / 2 + sign * (width / 2 - 18), height / 2);
    c.scale(sign, 1);
    c.beginPath();
    c.moveTo(-8, -11); c.lineTo(1, 0); c.lineTo(-8, 11);
    c.strokeStyle = distance < 13 ? "#ff5e34" : "#ffcf82";
    c.lineWidth = 3.5;
    c.stroke();
    c.restore();
  }
  marker(-1, left);
  marker(1, right);
}
