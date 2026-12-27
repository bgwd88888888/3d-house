import assert from "node:assert/strict";
import { test } from "node:test";
import { neutral, type Intent } from "../../lib/duel/input";
import { fighters, type Pair } from "../../lib/duel/roster";
import { step } from "../../lib/duel/simulation";
import { COOLDOWN, INTRO, MARGIN, newDuel, WIDTH, type Duel } from "../../lib/duel/state";

function match(picks: Pair<number> = [0,1], gap = 140) {
  const game = newDuel({picks,stage:0,mode:"versus"});
  game.phase = "fight";
  game.actors[1].x = game.actors[0].x + gap;
  return game;
}

function advance(game: Duel, count: number, first: Partial<Intent> = {}, second: Partial<Intent> = {}) {
  const inputs: Pair<Intent> = [{...neutral(),...first},{...neutral(),...second}];
  for (let i = 0; i < count; i++) step(game,inputs);
}

test("a simultaneous knockout awards no point, then play resumes with fresh bars", () => {
  const game = match([0,0]);
  for (const a of game.actors) a.hp = 1;
  advance(game,10,{strike:true},{strike:true});
  assert.equal(game.phase,"finish");
  assert.equal(game.winner,null);
  assert.deepEqual(game.scores,[0,0]);
  assert.ok(game.actors.every(a => !a.hp && !a.trailHp));
  advance(game,140);
  assert.equal(game.round,2);
  assert.ok(game.actors.every(a => a.hp === 100 && a.energy === 0));
});

test("two points are required and the clock stops after the match", () => {
  const game = match();
  for (let i = 0; i < 3; i++) {
    game.actors[i === 1 ? 1 : 0].hp = 10;
    game.remaining = 1;
    advance(game,131);
    if (i < 2) advance(game,INTRO);
  }
  assert.deepEqual(game.scores,[1,2]);
  assert.equal(game.phase,"result");
  assert.equal(game.winner,1);
  const final = structuredClone(game);
  advance(game,80,{strike:true});
  assert.deepEqual(game,final);
});

test("holding attack links three hits, while distant attacks miss", () => {
  const game = match();
  advance(game,65,{strike:true});
  assert.equal(game.actors[0].streak,3);
  assert.ok(game.actors[1].hp < 85);
  const distant = match([5,9],600);
  advance(distant,110,{strike:true},{strike:true});
  assert.ok(distant.actors.every(a => a.hp === 100));
});

test("early guard absorbs a hit and a last-second guard staggers the attacker", () => {
  const game = match();
  advance(game,8,{strike:true},{guard:true});
  assert.equal(game.actors[1].hp,100);
  assert.ok(game.actors[1].poise < 100);
  const parry = match();
  advance(parry,4,{strike:true});
  advance(parry,4,{}, {guard:true});
  assert.ok(parry.actors[0].stun > 0);
  assert.equal(parry.actors[1].poise,100);
  assert.equal(parry.actors[1].hp,100);
});

test("a dash evades the active strike and passes through the opponent", () => {
  const game = match();
  advance(game,1,{dash:1,move:1},{strike:true});
  advance(game,11);
  assert.ok(game.actors[0].x > game.actors[1].x);
  assert.equal(game.actors[0].hp,100);
  assert.equal(game.actors[0].facing,-1);
});

test("a corner finisher leaves room to move instead of looping at point blank", () => {
  const game = match();
  game.actors[1].x = WIDTH - MARGIN;
  game.actors[0].x = game.actors[1].x - 118;
  advance(game,65,{strike:true});
  assert.equal(game.actors[0].streak,3);
  const hp = game.actors[1].hp;
  advance(game,36,{strike:true});
  assert.ok(game.actors[1].x - game.actors[0].x > game.actors[0].hero.reach);
  assert.equal(game.actors[1].hp,hp);
  assert.equal(game.actors[1].stun,0);
});

test("the full meter is required for the ultimate and it is spent once", () => {
  const game = match([1,0],500);
  advance(game,1,{ultimate:true});
  assert.equal(game.actors[0].motion,"idle");
  game.actors[0].energy = 100;
  advance(game,1,{ultimate:true});
  assert.equal(game.actors[0].motion,"ultimate");
  advance(game,70,{ultimate:true});
  assert.ok(game.actors[1].hp < 80);
  assert.ok(game.actors[0].energy < 5);
  assert.equal(game.actors[0].motion,"idle");
});

test("new rounds cannot inherit the previous timer, projectiles or hit effects", () => {
  const game = match([8,3],600);
  advance(game,20,{skill:true});
  assert.equal(game.shots.length,1);
  game.remaining = 1;
  advance(game,131);
  assert.equal(game.shots.length,0);
  assert.equal(game.effects.length,0);
  assert.equal(game.remaining,3600);
  assert.equal(game.actors[0].cooldown,0);
});

for (const [id, hero] of fighters.entries()) {
  test(hero.name + " · " + hero.skill + " has an effective use and enforces cooldown", () => {
    const game = match([id,0],hero.art === "pull" ? 440 : 140);
    advance(game,1,{skill:true});
    assert.equal(game.actors[0].cooldown,COOLDOWN);
    advance(game,58,{skill:true},hero.art === "counter" ? {strike:true} : {});
    const [a,b] = game.actors;
    assert.ok(b.hp < 100);
    assert.equal(a.hp,100);
    assert.ok(a.cooldown > 178 && a.cooldown < COOLDOWN);
    assert.equal(a.motion,"idle");
    if (hero.art === "blink") assert.ok(a.x > b.x);
    if (hero.art === "pull") assert.ok(Math.abs(a.x - b.x) < 160);
    if (hero.art === "gale") assert.equal(a.streak,2);
  });
}

test("jumping clears a quake, a held guard breaks, and frost temporarily stops movement", () => {
  const jump = match([3,1]);
  advance(jump,23,{skill:true},{jump:true});
  assert.equal(jump.actors[1].hp,100);
  const block = match([3,1]);
  advance(block,25,{skill:true},{guard:true});
  assert.ok(block.actors[1].hp < 100);
  assert.ok(block.effects.some(e => e.kind === "break"));
  const frost = match([1,0]);
  advance(frost,22,{skill:true});
  assert.ok(frost.actors[1].chill > 0);
  advance(frost,60,{}, {move:1});
  assert.equal(frost.actors[1].chill,0);
  assert.equal(frost.actors[1].motion,"run");
});

test("match records persist across round boundaries and start empty on a rematch", () => {
  const game = match();
  advance(game,65,{strike:true});
  assert.equal(game.records[0].hits,3);
  assert.equal(game.records[0].longest,3);
  game.remaining = 1;
  advance(game,145);
  assert.equal(game.round,2);
  assert.equal(game.records[0].hits,3);
  assert.equal(newDuel(game.match).records[0].hits,0);
});
