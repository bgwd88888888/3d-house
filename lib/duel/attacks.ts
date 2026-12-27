import type { Art, Side } from "./roster";
import { bound, effect, type Actor, type Duel, type Shot } from "./state";

export interface Impact {
  side: Side;
  kind: Art | "ultimate" | "strike";
  damage: number;
  force: number;
}

function launch(game: Duel, a: Actor, kind: Shot["kind"], damage: number, speed: number, radius: number, y: number, delay = 0) {
  const distance = kind === "bloom" ? Math.min(300, Math.abs(a.target - a.x)) : 74;
  const x = kind === "bolt" ? a.target : bound(a.x + a.facing * distance);
  const life = kind === "bolt" ? 6 : kind === "bloom" ? 175 : 90;
  game.shots.push({side: a.side, kind, x, y, vx: speed * a.facing, age: 0, life, damage, radius, delay});
}

function attack(game: Duel, a: Actor, b: Actor, impacts: Impact[]) {
  const { side, age, hero } = a;
  const distance = (b.x - a.x) * a.facing;
  function melee(kind: Impact["kind"], damage: number, force: number, range: number, high = 145) {
    if (a.hit || distance < -30 || distance > range || Math.abs(a.y - b.y) > high) return;
    a.hit = true;
    impacts.push({side, kind, damage, force});
  }

  if (a.motion === "strike") {
    const windup = a.chain === 3 ? 10 : 6;
    if (age === windup) effect(game, a, "swing", 12);
    if (age >= windup && age <= windup + 5) {
      melee("strike", Math.round([0, 7, 8, 11][a.chain] * hero.power), a.chain === 3 ? 19 : 6, hero.reach);
    }
  }
  if (a.motion === "ultimate" && age === 24) {
    launch(game, a, "ultimate", 31, 21, 96, 99);
    effect(game, a, "burst", 23);
  }
  if (a.motion !== "skill") return;
  switch (hero.art) {
    case "rush":
      if (age >= 6 && age <= 18) melee("rush", 16, 20, 219);
      break;
    case "ice":
      if (age === 10) launch(game, a, "ice", 14, 15, 32, 96);
      break;
    case "blink":
      if (age >= 11 && age <= 16) melee("blink", 12, 13, 205);
      break;
    case "quake":
      if (age === 17) {
        effect(game, a, "burst", 20, a.x, 10);
        melee("quake", 22, 17, 338, 50);
      }
      break;
    case "gale":
      if (age === 8 || age === 23) launch(game, a, "gale", 9, 18, 49, age === 8 ? 65 : 133);
      break;
    case "bolt":
      if (age === 1) launch(game, a, "bolt", 15, 0, 70, 155, 26);
      break;
    case "upper":
      if (age >= 7 && age <= 17) melee("upper", 17, 14, 188, 222);
      break;
    case "pull":
      if (age >= 12 && age <= 15) melee("pull", 12, 0, 493);
      break;
    case "bloom":
      if (age === 12) launch(game, a, "bloom", 22, 0, 88, 32, 4);
      break;
  }
}

// Collect both sides' hits before applying damage, so a trade can cause a double KO.
export function findImpacts(game: Duel) {
  const impacts: Impact[] = [];
  const [first, second] = game.actors;
  attack(game, first, second, impacts);
  attack(game, second, first, impacts);
  game.shots = game.shots.filter(s => {
    s.age++;
    if (s.delay > 0) {
      s.delay--;
      return true;
    }
    s.x += s.vx;
    const target = s.side === 0 ? second : first;
    const above = s.y - target.y;
    if (Math.abs(target.x - s.x) < s.radius + 40 && (s.kind === "bolt" || (above > -s.radius && above < 190 + s.radius))) {
      impacts.push({side: s.side, kind: s.kind, damage: s.damage, force: s.kind === "ultimate" ? 25 : 10});
      return false;
    }
    return --s.life > 0 && s.x > -100 && s.x < 1380;
  });
  return impacts;
}
