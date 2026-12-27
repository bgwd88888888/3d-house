import { neutral, type Intent } from "./input";
import type { Art } from "./roster";
import type { Duel } from "./state";

const skillRange: Record<Art, number> = {
  counter: 210, pull: 465, ice: 820, gale: 925, upper: 272, blink: 1200,
  rush: 425, bolt: 1200, quake: 310, bloom: 340,
};

// A decision lasts several ticks so the sparring partner has a human-scale reaction window.
export function decide(game: Duel, roll: number): Intent {
  const [foe, self] = game.actors;
  const intent = neutral();
  const gap = Math.abs(foe.x - self.x), toward = Math.sign(foe.x - self.x);
  const threat = game.shots.some(s => !s.side && Math.abs(s.x - self.x) < 285)
    || (gap < 240 && (foe.motion === "strike" || foe.motion === "skill"));
  if (threat && roll < 0.46) {
    intent.guard = true;
  } else if (self.energy >= 100 && gap < 500 && roll < 0.64) {
    intent.ultimate = true;
  } else if (!self.cooldown && gap <= skillRange[self.hero.art] && roll > 0.55) {
    intent.skill = true;
  } else if (gap <= self.hero.reach + 10) {
    intent.strike = roll > 0.25;
    intent.move = roll < 0.18 ? -toward : 0;
    intent.jump = roll < 0.06;
  } else {
    intent.move = toward;
    intent.jump = roll < 0.08;
    intent.dash = roll > 0.82 && gap > 350 ? toward : 0;
  }
  return intent;
}
