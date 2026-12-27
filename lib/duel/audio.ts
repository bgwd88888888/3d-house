import type { Duel, EffectKind } from "./state";

type Clip = "cut" | "impact" | "gong";
const cues: Partial<Record<EffectKind, [Clip, number, number]>> = {
  hit: ["impact", 0.36, 1.15], swing: ["cut", 0.32, 1.1], burst: ["impact", 0.39, 0.74],
  shield: ["impact", 0.23, 1.5], parry: ["gong", 0.4, 1.7], cast: ["cut", 0.38, 0.62],
  ready: ["gong", 0.16, 1.9], power: ["gong", 0.42, 0.7], break: ["impact", 0.42, 0.88],
};

export class DuelAudio {
  private context?: AudioContext;
  private buffers = new Map<Clip, AudioBuffer>();
  private theme?: HTMLAudioElement;
  private muted = false;

  unlock() {
    if (this.muted || typeof AudioContext === "undefined") return;
    if (!this.context) {
      const ctx = this.context = new AudioContext();
      for (const key of ["cut", "impact", "gong"] as const) {
        fetch(`/games/duel/${key}.mp3`).then(r => r.arrayBuffer()).then(data => ctx.decodeAudioData(data))
          .then(buffer => this.buffers.set(key, buffer)).catch(() => {});
      }
    }
    if (this.context.state === "suspended") void this.context.resume().catch(() => {});
  }

  private play(key: Clip, volume: number, rate: number) {
    const buffer = this.buffers.get(key);
    if (this.muted || !buffer || !this.context) return;
    const source = this.context.createBufferSource(), gain = this.context.createGain();
    source.buffer = buffer;
    source.playbackRate.value = rate;
    gain.gain.value = volume;
    source.connect(gain).connect(this.context.destination);
    source.start();
  }

  pick() {
    this.unlock();
    this.play("cut", 0.16, 1.48);
  }

  update(game: Duel) {
    if (this.muted || game.stopped) return;
    if ((game.phase === "intro" && game.phaseTime === 25) || (game.phase === "finish" && game.phaseTime === 1)) {
      this.play("gong", 0.41, game.phase === "intro" ? 0.95 : 0.74);
    }
    for (const effect of game.effects) {
      const cue = cues[effect.kind];
      if (effect.age === 1 && cue) this.play(...cue);
    }
  }

  music(playing: boolean, muted: boolean) {
    this.muted = muted;
    if (!playing || muted) {
      this.theme?.pause();
      if (muted) void this.context?.suspend().catch(() => {});
      return;
    }
    this.unlock();
    if (!this.theme) {
      this.theme = new Audio("/games/duel/battle.mp3");
      this.theme.loop = true;
      this.theme.volume = 0.36;
    }
    void this.theme.play().catch(() => {});
  }

  reset() {
    this.theme?.pause();
    if (this.theme) this.theme.currentTime = 0;
  }

  dispose() {
    this.reset();
    void this.context?.close();
    this.context = undefined;
    this.buffers.clear();
  }
}
