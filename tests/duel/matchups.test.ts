import assert from "node:assert/strict";
import { test } from "node:test";
import { neutral, type Intent } from "../../lib/duel/input";
import { decide } from "../../lib/duel/opponent";
import { fighters, sides, type Pair, type Side } from "../../lib/duel/roster";
import { step } from "../../lib/duel/simulation";
import { MARGIN, newDuel, WIDTH, type Duel } from "../../lib/duel/state";

function bot(game: Duel, side: Side, roll: number) {
  if (side === 1) return decide(game, roll);
  return decide({
    ...game,
    actors: [game.actors[1], game.actors[0]],
    shots: game.shots.map(shot => ({...shot, side: shot.side ? 0 : 1})),
  }, roll);
}

function simulate(picks: Pair<number>, random: () => number) {
  const game = newDuel({picks, stage: 0, mode: "versus"});
  game.phase = "fight";
  const inputs: Pair<Intent> = [neutral(), neutral()];
  const wait = [0, 0];
  for (let tick = 0; tick < 5000; tick++) {
    if (!game.stopped) {
      for (const side of sides) {
        if (--wait[side] > 0) continue;
        inputs[side] = bot(game, side, random());
        wait[side] = 12 + Math.floor(random()*9);
      }
    }
    step(game, inputs);
    for (const a of game.actors) {
      assert.ok(a.x >= MARGIN && a.x <= WIDTH - MARGIN && a.y >= 0);
      assert.ok(a.hp >= 0 && a.hp <= 100 && a.energy >= 0 && a.energy <= 100);
    }
    if (game.phase !== "fight") return game.winner;
  }
  assert.fail("Round did not finish");
}

test("all ordered matchups finish within the arena, including mirror matches", () => {
  let seed = 0x291b3658;
  const random = () => ((seed = (1664525 * seed + 1013904223) >>> 0) / 2 ** 32);
  const repeats = process.env.DUEL_BALANCE ? 100 : 1;
  const wins = fighters.map(() => 0);
  let draws = 0;
  for (const left of fighters.keys()) {
    for (const right of fighters.keys()) {
      for (let n = 0; n < repeats; n++) {
        const winner = simulate([left, right], random);
        if (winner === null) draws++;
        else wins[winner ? right : left]++;
      }
    }
  }
  assert.equal(wins.reduce((total, value) => total + value, draws), fighters.length ** 2 * repeats);
  if (process.env.DUEL_BALANCE) {
    const appearances = 2 * fighters.length * repeats;
    console.log({draws}, fighters.map((hero, id) => [hero.name, (100*wins[id]/appearances).toFixed(1)+"%"]));
  }
});
