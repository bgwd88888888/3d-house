import type { Impact } from "./attacks";
import { activeCounter, bound, charge, effect, motion, rival, type Actor, type Duel } from "./state";

function evade(a: Actor) {
  return (a.motion === "dash" && a.age < 8)
    || (a.motion === "skill" && a.hero.art === "blink" && a.age < 10)
    || (a.motion === "ultimate" && a.age < 24);
}

function hit(game: Duel, from: Actor, to: Actor, attack: Impact) {
  const {kind, force, damage} = attack;
  const heavy = kind !== "strike" || force > 10;
  const direction = Math.sign(to.x - from.x) || from.facing;
  const broken = to.motion === "guard";
  if (broken) {
    to.poise = 48;
    effect(game, to, "break", 28);
  }
  if (kind === "pull") {
    to.x = bound(from.x + direction * 134);
    to.vx = 0;
  } else {
    to.vx = direction * force;
  }
  if (kind === "upper" || kind === "quake" || kind === "ultimate") to.vy = kind === "upper" ? 15 : 10;
  to.stun = broken ? 27 : kind === "ice" ? 48 : kind === "pull" ? 37 : heavy ? 20 : 12;
  to.chill = kind === "ice" ? to.stun : 0;
  to.flash = 9;
  to.hp = Math.max(0, to.hp - Math.round(damage * 0.75));
  if (kind === "strike" && force > 10 && bound(to.x + direction * 75) !== to.x + direction * 75) {
    from.recoil = -direction * (from.hero.reach - 65) * 0.21;
  }
  motion(to, "hurt");
  to.follow = 0;
  to.buffer = null;
  from.streak++;
  const record = game.records[from.side];
  record.hits++;
  record.longest = Math.max(record.longest, from.streak);
  from.comboTime = 49;
  if (kind !== "ultimate") charge(game, from, damage * 1.12);
  charge(game, to, damage * .84);
  game.stopped = Math.max(game.stopped, heavy ? 6 : 3);
  game.shake = Math.max(game.shake, kind === "ultimate" ? 17 : heavy ? 10 : 5);
  effect(game, from, "hit", 19, to.x - direction * 32, to.y + 110);
}

function defend(game: Duel, a: Actor, b: Actor, attack: Impact) {
  const perfect = b.age < 5;
  if (!perfect && (attack.kind === "quake" || b.poise <= attack.damage * 2.8)) return false;
  game.records[b.side].guards++;
  b.poise = Math.max(0, b.poise - (perfect ? 0 : attack.damage * 2.8));
  const chip = attack.kind === "strike" ? 0 : Math.floor(attack.damage * 0.18);
  b.hp = Math.max(0, b.hp - (perfect ? 0 : chip));
  charge(game, b, perfect ? 22 : 5);
  b.x = bound(b.x - b.facing * (perfect ? 0 : 18));
  if (perfect && Math.abs(a.x - b.x) < 260) {
    motion(a, "hurt");
    a.stun = 20;
    a.vx = b.facing * 5;
  }
  effect(game, b, perfect ? "parry" : "shield", 22, b.x + b.facing * 58);
  game.stopped = perfect ? 7 : 3;
  game.shake = 3;
  return true;
}

export function applyImpact(game: Duel, attack: Impact) {
  const a = game.actors[attack.side], b = game.actors[rival(attack.side)];
  if (evade(b)) return;
  if (activeCounter(b)) {
    motion(b, "idle");
    effect(game, b, "parry", 25);
    b.x = bound(a.x - b.facing * 150);
    hit(game, b, a, {side: b.side, kind: "counter", damage: 15, force: 18});
    return;
  }
  if (b.motion === "guard" && defend(game, a, b, attack)) return;
  hit(game, a, b, attack);
}
