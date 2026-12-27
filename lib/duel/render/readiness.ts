import type { Actor } from "../state";

export function readiness(actor: Actor) {
  return {cooldown: Math.ceil(actor.cooldown / 60), charged: actor.energy >= 100};
}

export type Readiness = ReturnType<typeof readiness>;

export function readinessChanged(actor: Actor, previous: Readiness) {
  const next = readiness(actor);
  return next.cooldown !== previous.cooldown || next.charged !== previous.charged;
}
