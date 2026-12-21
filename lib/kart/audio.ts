import type { Cue } from "./drive";
import type { Driver } from "./grid";

const tones: Partial<Record<Cue, number[]>> = {
  tick: [466], go: [932], launch: [640, 960, 1280], cell: [880, 1320], empty: [160, 107],
  trick: [794, 1050, 1550], land: [390, 780], lap: [660, 831, 988], reset: [493, 370],
  finish: [440, 554, 659, 880, 659, 880, 1108, 1319],
  collect: [523, 784, 1046], incoming: [990, 660, 990], blocked: [1175, 1568], strike: [740, 880],
  shield: [622, 831, 1244], pulse: [415, 277, 139], seeker: [139, 277, 415], noTarget: [170, 140],
};

function createAudio() {
  const ctx = new AudioContext();
  const output = ctx.createGain();
  output.gain.value = 0.78;
  const limiter = ctx.createDynamicsCompressor();
  output.connect(limiter);
  limiter.connect(ctx.destination);
  const buffer = ctx.createBuffer(1, ctx.sampleRate, ctx.sampleRate);
  const samples = buffer.getChannelData(0);
  for (let i = 0; i < samples.length; i++) samples[i] = Math.random() * 2 - 1;

  function voice(type: OscillatorType | "noise", cutoff: number) {
    const filter = ctx.createBiquadFilter();
    filter.type = type === "noise" ? "bandpass" : "lowpass";
    filter.frequency.value = cutoff;
    const gain = ctx.createGain();
    gain.gain.value = 0;
    const source = type === "noise" ? ctx.createBufferSource() : ctx.createOscillator();
    if (source instanceof AudioBufferSourceNode) {
      source.buffer = buffer;
      source.loop = true;
    } else if (type !== "noise") source.type = type;
    source.connect(filter).connect(gain).connect(output);
    source.start();
    return { source, filter, gain: gain.gain };
  }

  const motor = voice("sawtooth", 425);
  const high = voice("triangle", 620);
  const wind = voice("noise", 420);
  const skid = voice("noise", 2140);
  const burst = voice("noise", 750);

  function note(hz: number, t: number, duration: number, amp: number, type: OscillatorType = "sine", endHz?: number) {
    const osc = ctx.createOscillator();
    const envelope = ctx.createGain();
    osc.type = type;
    osc.frequency.setValueAtTime(hz, t);
    if (endHz) osc.frequency.exponentialRampToValueAtTime(endHz, t + duration);
    envelope.gain.setValueAtTime(0, t);
    envelope.gain.linearRampToValueAtTime(amp, t + 0.009);
    envelope.gain.exponentialRampToValueAtTime(0.0001, t + duration);
    osc.connect(envelope).connect(output);
    osc.start(t); osc.stop(t + duration + 0.02);
  }

  function impact(hz: number, duration: number, volume: number) {
    const t = ctx.currentTime;
    burst.filter.frequency.setTargetAtTime(hz, t, 0.025);
    burst.gain.cancelScheduledValues(t);
    burst.gain.setValueAtTime(volume, t);
    burst.gain.exponentialRampToValueAtTime(0.001, t + duration);
  }
  function cue(event: Cue) {
    const t = ctx.currentTime;
    const win = event === "finish";
    tones[event]?.forEach((hz, i) => note(hz, t + i * (win ? 0.113 : 0.078), win || event === "go" ? 0.48 : 0.237, 0.23, "triangle"));
    if (event === "wall" || event === "bump" || event === "damaged") {
      const hard = event !== "bump";
      impact(382, hard ? 0.46 : 0.23, hard ? 0.86 : 0.42);
      note(112, t, 0.19, 0.51, "sine", 37);
    }
    if (event === "mini" || event === "superMini" || event === "nitro" || event === "pad" || event === "jump" || event === "overdrive") {
      if (event === "superMini") note(932, t + 0.09, 0.23, 0.14, "triangle", 1397);
      const long = event === "nitro" || event === "overdrive";
      impact(978, long ? 1.38 : 0.64, 0.57);
      note(108, t, long ? 0.74 : 0.43, 0.16, "triangle", 748);
    }
  }

  let next = 0;
  let beat = 0;
  function music(time: number) {
    const bass = [55, 65.406, 48.999, 43.654][Math.floor(beat / 16) % 4];
    if (beat % 4 === 0) note(142, time, 0.17, 0.255, "sine", 38);
    if (beat % 4 === 2) note(3900, time, 0.038, 0.024, "triangle", 1600);
    if (beat % 2 === 0) note(bass * (beat % 8 ? 2 : 1), time, 0.26, 0.15, "triangle");
    const key = [0, 7, 12, 15, 12, 7, 17, 15, 12, 7, 3, 10, 12, 15, 19, 17][beat % 16];
    if (beat % 4 !== 0) note(bass * 4 * 2 ** (key / 12), time, 0.29, 0.048, "triangle");
    beat++;
  }

  function update(car: Driver, gas: boolean, song: boolean) {
    const t = ctx.currentTime;
    const speed = Math.abs(car.speed);
    const pitch = 46 + speed * 2.2 + (speed % 12) * 2.45 + (gas ? 21 : 0);
    if (motor.source instanceof OscillatorNode) motor.source.frequency.setTargetAtTime(pitch, t, 0.064);
    if (high.source instanceof OscillatorNode) high.source.frequency.setTargetAtTime(pitch * 1.504, t, 0.07);
    motor.gain.setTargetAtTime(gas ? 0.136 : 0.087, t, 0.05);
    high.gain.setTargetAtTime(speed * 0.0013, t, 0.06);
    wind.gain.setTargetAtTime(speed * 0.0031, t, 0.084);
    skid.gain.setTargetAtTime(car.drift ? 0.22 : 0, t, 0.065);
    skid.filter.frequency.setTargetAtTime(1350 + speed * 11, t, 0.03);
    if (!song) return;
    next = Math.max(t, next);
    while (next < t + 0.135) {
      music(next);
      next += 60 / 138 / 4;
    }
  }
  function silence() {
    for (const channel of [motor, high, wind, skid, burst]) {
      channel.gain.cancelScheduledValues(ctx.currentTime);
      channel.gain.setTargetAtTime(0, ctx.currentTime, 0.027);
    }
  }
  return { ctx, update, cue, silence };
}

export class RaceAudio {
  private sound?: ReturnType<typeof createAudio>;

  enable() {
    if (typeof AudioContext === "undefined") return;
    this.sound ??= createAudio();
    void this.sound.ctx.resume().catch(() => undefined);
  }

  play(cue: Cue) { this.sound?.cue(cue); }
  mix(car: Driver, gas: boolean, music: boolean) { this.sound?.update(car, gas, music); }
  fade() { this.sound?.silence(); }
  suspend() { void this.sound?.ctx.suspend().catch(() => undefined); }
  dispose() { void this.sound?.ctx.close().catch(() => undefined); }
}
