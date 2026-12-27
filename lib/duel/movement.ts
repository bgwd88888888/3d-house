import type { Intent } from "./input";
import { bound, COOLDOWN, effect, motion, type Actor, type Duel, type Motion } from "./state";

function updateClocks(a: Actor) {
  a.age++;
  for (const timer of ["cooldown", "dodge", "flash", "chill", "stun", "follow", "comboTime", "bufferTime"] as const) {
    if (a[timer] > 0) a[timer]--;
  }
  if (!a.comboTime) a.streak = 0;
  if (!a.bufferTime) a.buffer = null;
  if (a.flash < 1) a.trailHp = Math.max(a.hp, a.trailHp - 0.62);
  if (a.motion !== "guard" && !a.stun) a.poise = Math.min(100, a.poise + 0.65);
}

function busy(a: Actor) {
  switch (a.motion) {
    case "hurt": return a.stun > 0;
    case "dash": return a.age < 11;
    case "ultimate": return a.age < 51;
    case "skill": return a.age < (a.hero.art === "counter" ? 47 : 36);
    case "strike": return a.age < (a.chain === 3 ? 32 : 21);
    default: return false;
  }
}

function chooseMotion(game: Duel, a: Actor, b: Actor, input: Intent) {
  const action = input.ultimate && a.energy >= 100 ? "ultimate"
    : input.skill && !a.cooldown ? "skill" : input.jump ? "jump" : input.strike ? "strike" : null;
  if (action && (action !== "strike" || !a.buffer || a.buffer === "strike")) {
    a.buffer = action;
    a.bufferTime = action === "strike" ? 6 : 10;
  }
  const cancel = a.motion === "strike" && a.hit && (a.buffer === "skill" || a.buffer === "ultimate");
  if (busy(a) && !cancel) return;
  a.facing = Math.sign(b.x - a.x) || a.facing;
  const ground = a.y === 0;
  const held = a.buffer;
  if (ground && input.guard) {
    if (a.motion !== "guard") motion(a, "guard");
    a.vx = 0;
    a.buffer = null;
    return;
  }
  if (ground && input.dash && !a.dodge) {
    motion(a, "dash");
    a.dodge = 42;
    a.vx = input.dash * 23;
    a.buffer = null;
    effect(game, a, "dust", 20, a.x, 2);
    return;
  }
  if (held === "jump" && ground) {
    a.vy = 18;
    a.buffer = null;
    effect(game, a, "dust", 16, a.x, 2);
  } else if (held === "ultimate" && ground && a.energy >= 100) {
    motion(a, "ultimate");
    a.energy = 0;
    a.vx = 0;
    a.buffer = null;
    effect(game, a, "power", 43);
    return;
  } else if (held === "skill" && ground && !a.cooldown) {
    motion(a, "skill");
    a.cooldown = COOLDOWN;
    a.target = b.x;
    a.vx = 0;
    a.buffer = null;
    effect(game, a, "cast", 28);
    return;
  } else if (held === "strike") {
    motion(a, "strike");
    a.chain = a.follow && a.chain < 3 ? a.chain + 1 : 1;
    a.follow = 40;
    a.vx = ground ? 0 : a.vx;
    a.buffer = null;
    return;
  }
  const next: Motion = !ground || a.vy ? "jump" : input.move ? "run" : "idle";
  if (a.motion !== next) motion(a, next);
  a.vx = input.move * a.hero.speed;
}

function advance(a: Actor, b: Actor) {
  const {age, facing, motion: name} = a;
  if (name === "strike" && a.y === 0) a.vx = age > 3 && age < 9 ? facing * 6 : 0;
  if (name === "skill") {
    switch (a.hero.art) {
      case "rush":
        a.vx = age >= 5 && age <= 16 ? facing * 24 : 0;
        break;
      case "blink":
        if (age === 7) {
          const behind = bound(b.x + facing * 115);
          a.x = Math.abs(behind - b.x) < 100 ? b.x - facing * 115 : behind;
          a.facing = Math.sign(b.x - a.x);
        }
        break;
      case "upper":
        if (age === 7) a.vy = 14;
        a.vx = age > 3 && age < 16 ? facing * 11 : 0;
        break;
    }
  }
  a.x = bound(a.x + a.vx + a.recoil);
  a.recoil = Math.abs(a.recoil) < 0.25 ? 0 : a.recoil * 0.8;
  if (a.y > 0 || a.vy !== 0) {
    a.y = Math.max(0, a.y + a.vy);
    a.vy = a.y > 0 ? a.vy - 0.85 : 0;
  }
  if (name === "hurt" || name === "guard") a.vx *= 0.83;
}

export function moveFighters(game: Duel, inputs: [Intent, Intent]) {
  const [a, b] = game.actors;
  updateClocks(a);
  updateClocks(b);
  chooseMotion(game, a, b, inputs[0]);
  chooseMotion(game, b, a, inputs[1]);
  advance(a, b);
  advance(b, a);

  if (game.actors.some(actor => actor.motion === "dash" && actor.age < 9)) return;
  if (Math.abs(a.y - b.y) > 130 || Math.abs(a.x - b.x) >= 118) return;
  const left = a.x <= b.x ? a : b;
  const right = left === a ? b : a;
  left.x = bound((left.x + right.x - 118) / 2);
  right.x = bound(left.x + 118);
  left.x = right.x - 118;
}
