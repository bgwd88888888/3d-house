import type { Cue } from "./drive";
import type { Driver } from "./grid";

const ignition: Partial<Record<Cue, [rate: number, gain: number]>> = {
  launch: [0.94, 0.72], nitro: [0.84, 0.9], overdrive: [0.73, 1],
  mini: [1.48, 0.53], superMini: [1.17, 0.68], double: [1.09, 0.74],
  nitroDouble: [0.94, 0.82], pad: [1.28, 0.49], airMini: [1.6, 0.55],
  barrel: [1.29, 0.64], leap: [0.86, 0.77], jump: [1.08, 0.48], landingMini: [1.25, 0.62],
};

async function sample(ctx: AudioContext, id: string, signal: AbortSignal) {
  const res = await fetch(`/games/kart/sfx/${id}.wav`, { signal });
  if (res.ok) return ctx.decodeAudioData(await res.arrayBuffer());
}

export function powerSound(ctx: AudioContext, output: AudioNode) {
  const requests = new AbortController();
  const load = (id: string) => sample(ctx, id, requests.signal).catch(() => undefined);
  const pulses = new Set<AudioBufferSourceNode>();
  let attack: AudioBuffer | undefined;
  let preview = false;
  void load("ignite").then(clip => {
    attack = clip;
    if (preview) fire("nitro");
  });

  function loop(id: string) {
    const node = ctx.createBufferSource();
    const gain = ctx.createGain();
    gain.gain.value = 0;
    node.loop = true;
    node.connect(gain).connect(output);
    void load(id).then(clip => {
      if (!clip || requests.signal.aborted) return;
      node.buffer = clip;
      node.start();
    });
    return (volume: number, rate = 1) => {
      gain.gain.setTargetAtTime(volume, ctx.currentTime, volume ? 0.045 : 0.068);
      node.playbackRate.setTargetAtTime(rate, ctx.currentTime, 0.067);
      return !!node.buffer;
    };
  }

  const motor = loop("motor");
  const jet = loop("turbine");

  function fire(cue: Cue) {
    const pulse = ignition[cue];
    if (!pulse || !attack) return false;
    const source = ctx.createBufferSource();
    const gain = ctx.createGain();
    source.buffer = attack;
    source.playbackRate.value = pulse[0];
    gain.gain.value = pulse[1];
    source.connect(gain).connect(output);
    pulses.add(source);
    source.onended = () => { pulses.delete(source); };
    source.start();
    return true;
  }

  function mix(car: Driver, gas: boolean) {
    const speed = Math.abs(car.speed);
    const pedal = gas && !car.braking;
    const thrust = car.boostTime ? (car.doubleTime ? 0.58 : 0.46) : car.miniTime ? 0.32 : 0;
    jet(thrust, 0.78 + speed * 0.005 + (car.doubleTime ? 0.24 : 0));
    const rev = 0.73 + 1.38 * Math.min(speed / 58, 1) + (speed % 13) * 0.022;
    const load = pedal ? (car.height ? 0.14 : 0.23) : 0.105;
    return motor(load + Math.min(0.08, speed * 0.0012), rev * (pedal ? 1.08 : 0.89) + (car.model % 4) * 0.045);
  }

  function fade() {
    preview = false;
    motor(0);
    jet(0);
    for (const pulse of pulses) pulse.stop();
    pulses.clear();
  }

  function test() {
    preview = true;
    fire("nitro");
    jet(0.48, 1.1);
    motor(0.23, 1.6);
  }

  return { fire, mix, test, fade, dispose: () => requests.abort() };
}
