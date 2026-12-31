import type { Cue } from "./drive";

const pulses: Partial<Record<Cue, number>> = {
  wall: 44, damaged: 40, bump: 19, land: 31, jump: 14, barrel: 19, leap: 26, launch: 19, nitro: 22, double: 18,
  nitroDouble: 28, mini: 11, superMini: 15, landingMini: 14, airMini: 10, shield: 12,
  hoop: 8, bullseye: 23, smash: 16, hazard: 34, lantern: 12, helix: 17,
};

export class Haptics {
  private last = -Infinity;
  gain = 0;

  play(cue: Cue) {
    const duration = Math.round((pulses[cue] ?? 0) * this.gain);
    if (!duration || !navigator.vibrate) return;
    const now = performance.now();
    if (now - this.last < 85) return;
    this.last = now;
    navigator.vibrate(duration);
  }
}
