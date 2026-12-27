import assert from "node:assert/strict";
import { test } from "node:test";
import { grenadePosition, sight } from "../../lib/trench/battle/aim";
import { Battle } from "../../lib/trench/battle/battle";
import {
  airCooldown, blankInput, finalWave, waveSize, weapons,
  type Difficulty, type Fighter, type Input, type Options,
} from "../../lib/trench/battle/rules";
import { sequence } from "../../lib/trench/terrain/batch";
import { groundY } from "../../lib/trench/terrain/earth";

const hz = 60;
const dt = 1 / hz;
const standard: Options = { mode: "campaign", allies: 0, difficulty: 1 };

function advance(battle: Battle, seconds: number, controls: Partial<Input> = {}) {
  const keys = { ...blankInput(), ...controls };
  for (let i = 0; i < Math.round(seconds * hz); i++) battle.step(dt, keys);
}

function aim(battle: Battle, target: Fighter, height = 1) {
  const dx = target.x - battle.eye.x;
  const dy = target.y + height - battle.eye.y;
  battle.yaw = Math.atan2(dx, -target.z);
  battle.pitch = Math.atan2(dy, Math.hypot(dx, target.z));
}

function range(random: () => number = sequence(1)) {
  const battle = new Battle(standard, random);
  battle.unspawned = 0;
  battle.enemies = battle.enemies.slice(0, 2);
  for (const [index, soldier] of battle.enemies.entries()) {
    Object.assign(soldier, { x: 0, z: -14 - index * 14, speed: 0, shots: 0, run: 0 });
    soldier.y = groundY(soldier.x, soldier.z);
  }
  aim(battle, battle.enemies[0]);
  battle.events.length = 0;
  return battle;
}

test("the nearest living target intercepts a round, and headshots are credited once", () => {
  const b = range();
  const [near, far] = b.enemies;
  assert.equal(sight(b.eye, b.ray, [far, near]).target, near);
  advance(b, dt, { tap: true });
  assert.equal(near.hp, 100 - weapons[0].damage);
  assert.equal(far.hp, 100);
  advance(b, .15);
  aim(b, near, 1.52);
  advance(b, dt, { tap: true });
  assert.equal(b.headshots, 1);
  assert.equal(b.kills, 1);
  assert.equal(b.hits, 2);
  assert.equal(b.ammo, weapons[0].capacity - 2);
  aim(b, far);
  assert.equal(sight(b.eye, b.ray, b.enemies).target, far);
});

test("rifle and sniper sights, magazine isolation, switching and automatic reload", () => {
  for (const weapon of [1, 2] as const) {
    const b = range();
    b.select(weapon);
    advance(b, .2, { fire: true });
    assert.equal(b.shots, 0);
    advance(b, .6, { aim: true });
    assert.ok(Math.abs(b.fov - weapons[weapon].fov) < .1);
    advance(b, dt, { tap: true, aim: true });
    assert.equal(b.kills, 1);
    assert.equal(b.ammo, b.gun.capacity - 1);
    b.refill();
    advance(b, .5);
    b.select(0);
    assert.equal(b.reload, 0);
    assert.equal(b.ammo, weapons[0].capacity);
    b.select(weapon);
    assert.equal(b.ammo, b.gun.capacity - 1);
    b.magazines[weapon] = 0;
    advance(b, b.gun.interval + b.gun.reload + .5);
    assert.equal(b.ammo, b.gun.capacity);
    assert.ok(b.events.some(e => e.type === "ready"));
  }
});

test("taking cover blocks incoming hits, heals after a delay and locks offensive actions", () => {
  const b = range(() => 0);
  b.hp = 40;
  b.enemies[0].shots = 1;
  b.enemies[0].timer = 0;
  advance(b, .8, { cover: true, fire: true, move: -1 });
  assert.equal(b.hp, 40);
  assert.ok(b.events.some(e => e.type === "tracer" && e.team === "enemy"));
  b.support("grenade");
  b.support("air");
  advance(b, 2, { cover: true, fire: true, move: -1 });
  assert.ok(b.hp > 40);
  assert.equal(b.eye.x, -3);
  assert.equal(b.shots, 0);
  assert.equal(b.bombs.length, 0);
  assert.equal(b.plane, null);
});

test("an exposed defender can be killed before the trench is breached", () => {
  const b = range(() => 0);
  b.hp = 1;
  b.enemies[0].shots = 1;
  b.enemies[0].timer = 0;
  advance(b, .8);
  assert.equal(b.hp, 0);
  assert.equal(b.line, 100);
  assert.equal(b.phase, "lost");
  assert.ok(b.events.some(e => e.type === "hurt"));
});

test("a grenade follows an arc, consumes one charge, and resolves its blast once", () => {
  const b = range();
  b.support("grenade");
  b.support("grenade");
  assert.equal(b.grenades, 2);
  assert.equal(b.bombs.length, 1);
  const { start, target, duration } = b.bombs[0];
  assert.deepEqual(grenadePosition(start, target, 0), start);
  assert.ok(grenadePosition(start, target, .5).y > start.y);
  assert.ok(Math.abs(grenadePosition(start, target, 1).y - target.y) < 1e-8);
  advance(b, duration - .1, { fire: false });
  assert.equal(b.kills, 0);
  advance(b, .5);
  assert.equal(b.kills, 1);
  assert.equal(b.bombs.length, 0);
  assert.equal(b.events.filter(e => e.type === "burst").length, 1);
  assert.ok(b.events.some(e => e.type === "hit" && e.kill && e.via === "grenade"));
});

test("air support makes a delayed nine-bomb pass, then obeys its cooldown", () => {
  const b = range();
  b.support("air");
  const plane = b.plane;
  assert.ok(plane);
  advance(b, 1);
  b.support("air");
  assert.equal(b.plane, plane);
  assert.equal(plane.dropped, 0);
  advance(b, 6);
  assert.equal(b.plane, null);
  assert.equal(b.events.filter(e => e.type === "burst").length, 9);
  assert.ok(b.events.some(e => e.type === "hit" && e.kill && e.via === "strike"));
  assert.equal(b.kills, 1);
  advance(b, airCooldown);
  b.support("air");
  assert.equal(b.events.filter(e => e.type === "air").length, 2);
});

test("a breach can end the match independently of player health", () => {
  const b = new Battle(standard, sequence(8));
  for (const s of b.enemies) s.z = -4.1;
  advance(b, dt);
  assert.equal(b.line, 0);
  assert.equal(b.hp, 100);
  assert.equal(b.phase, "lost");
  assert.equal(b.kills, 0);
  const elapsed = b.time;
  advance(b, 1, { fire: true });
  assert.equal(b.time, elapsed);
  assert.equal(b.shots, 0);
});

test("resupply restores damaged defenses, ammunition, health and throwable charges", () => {
  const b = range();
  b.hp = 50;
  b.line = 60;
  b.grenades = 0;
  b.magazines = [20, 2, 4];
  for (const s of b.enemies) s.hp = 0;
  advance(b, dt);
  assert.equal(b.phase, "resupply");
  b.support("air");
  assert.equal(b.plane, null);
  advance(b, b.countdown + dt);
  assert.equal(b.phase, "combat");
  assert.equal(b.wave, 2);
  assert.equal(b.remaining, waveSize(2, standard.difficulty));
  assert.deepEqual(b.magazines, weapons.map(w => w.capacity));
  assert.equal(b.hp, 90);
  assert.equal(b.line, 80);
  assert.equal(b.grenades, 2);
});

type Style = "idle" | "novice" | "steady";

// Machine gun only. Both active profiles deliberately wait between bursts, without using support or cover.
function simulate(options: Options, style: Style, seed: number) {
  const b = new Battle(options, sequence(seed));
  const error = sequence(10000 + seed);
  const keys = blankInput();
  const novice = style === "novice";
  const cycle = novice ? 42 : 18;
  for (let frame = 0; frame < hz * 360 && !b.finished && b.wave <= finalWave; frame++) {
    const offset = frame % cycle;
    if (style !== "idle" && offset === 0) {
      let nearest: Fighter | undefined;
      for (const s of b.enemies) if (s.hp > 0 && (!nearest || s.z > nearest.z)) nearest = s;
      keys.fire = !!nearest;
      if (nearest) {
        aim(b, nearest, .97 - .34 * nearest.crouch);
        b.yaw += error(-1, 1) * (novice ? .02 : .002);
        b.pitch += error(-1, 1) * (novice ? .009 : .002);
      }
    }
    if (offset >= (novice ? 20 : 12)) keys.fire = false;
    b.step(dt, keys);
    b.events.length = 0;
  }
  return b;
}

test("solo accurate fire can defend six waves, with endless mode carrying on afterwards", () => {
  const b = simulate(standard, "steady", 15);
  assert.equal(b.phase, "won");
  assert.equal(b.wave, finalWave);
  const count = Array.from({ length: finalWave }, (_, i) => waveSize(i + 1, standard.difficulty));
  assert.equal(b.kills, count.reduce((a, n) => a + n, 0));
  assert.equal(b.assists, 0);
  assert.ok(b.hits <= b.shots);
  const endless = simulate({ ...standard, mode: "endless" }, "steady", 15);
  assert.equal(endless.wave, finalWave + 1);
  assert.equal(endless.phase, "combat");
});

test("AI allies participate but cannot hold the line indefinitely without the player", () => {
  for (const allies of [0, 2, 4, 6]) {
    const b = simulate({ ...standard, allies }, "idle", 15);
    assert.equal(b.allies.length, allies);
    assert.equal(b.phase, "lost");
    assert.equal(b.kills, 0);
    assert.equal(b.assists > 0, allies > 0);
  }
});

// Optional deterministic balance sweep. Run BALANCE=1 npx --no-install jiti tests/trench/battle.test.ts
if (process.env.BALANCE) {
  test("sample campaign balance across difficulties and squad sizes", t => {
    const levels: Difficulty[] = [0, 1, 2];
    for (const difficulty of levels) {
      for (const allies of [0, 2, 4, 6]) {
        for (const style of ["idle", "novice", "steady"] as const) {
          const runs = Array.from({ length: 10 }, (_, i) => simulate({ ...standard, allies, difficulty }, style, i + 1));
          const wins = runs.filter(b => b.phase === "won").length;
          const mean = (f: (b: Battle) => number) => (runs.reduce((n, b) => n + f(b), 0) / runs.length).toFixed(1);
          t.diagnostic(`difficulty=${difficulty} allies=${allies} ${style}: ${wins}/10 wins, wave ${mean(b => b.wave)}, ${mean(b => b.time)}s, assists ${mean(b => b.assists)}, accuracy ${mean(b => b.hits * 100 / (b.shots || 1))}%`);
          assert.ok(runs.every(b => b.finished));
        }
      }
    }
  });
}
