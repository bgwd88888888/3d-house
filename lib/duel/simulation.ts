import { findImpacts } from "./attacks";
import { applyImpact } from "./damage";
import type { Intent } from "./input";
import { moveFighters } from "./movement";
import type { Pair } from "./roster";
import { charge, INTRO, motion, newDuel, type Duel } from "./state";

function finishRound(game: Duel) {
  const [a, b] = game.actors;
  const winner = a.hp === b.hp ? null : a.hp > b.hp ? 0 : 1;
  game.winner = winner;
  if (winner !== null) game.scores[winner]++;
  game.phase = "finish";
  game.phaseTime = 0;
  game.shots.length = 0;
  for (const actor of game.actors) {
    motion(actor, actor.side === winner ? "idle" : "down");
    actor.chill = 0;
    actor.flash = 0;
    actor.trailHp = actor.hp;
  }
}

function nextRound(game: Duel) {
  if (game.scores.includes(2)) {
    game.phase = "result";
    return;
  }
  const fresh = newDuel(game.match, game.round + 1, game.scores);
  Object.assign(game, fresh, {records: game.records});
}

export function step(game: Duel, inputs: Pair<Intent>) {
  if (game.phase === "result") return;
  if (game.stopped > 0) {
    game.stopped--;
    return;
  }
  game.tick++;
  game.phaseTime++;
  game.shake *= 0.79;
  game.effects = game.effects.filter(e => ++e.age < e.life);

  if (game.phase === "intro") {
    if (game.phaseTime >= INTRO) {
      game.phase = "fight";
      game.phaseTime = 0;
    }
    return;
  }
  if (game.phase === "finish") {
    for (const a of game.actors) {
      a.y = Math.max(0, a.y - 12);
      a.age++;
    }
    if (game.phaseTime >= 130) nextRound(game);
    return;
  }
  game.remaining--;
  moveFighters(game, inputs);
  const impacts = findImpacts(game);
  for (const attack of impacts) applyImpact(game, attack);
  for (const a of game.actors) charge(game, a, 0.042);
  if (game.remaining <= 0 || game.actors.some(a => a.hp <= 0)) finishRound(game);
}
