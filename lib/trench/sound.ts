import type { Cue } from "./battle/rules";
import { clamp } from "./battle/rules";

const samples = ["field", "shot", "plane", "blast"] as const;
type Sample = typeof samples[number];

export function createSound(asset: (path: string) => string) {
  const context = new AudioContext({latencyHint: "interactive"});
  const bus = context.createGain();
  const compressor = context.createDynamicsCompressor();
  bus.connect(compressor).connect(context.destination);
  const buffers = new Map<Sample, AudioBuffer>();
  const sources = new Set<AudioBufferSourceNode>();
  const noise = context.createBuffer(1, context.sampleRate * .14, context.sampleRate);
  const values = noise.getChannelData(0);
  for (let i = 0; i < values.length; i++) values[i] = Math.random() * 2 - 1;
  let active = false, ambience: AudioBufferSourceNode | undefined;

  function play(name: Sample, gain: number, rate = 1, pan = 0, loop = false) {
    const buffer = buffers.get(name);
    if (!buffer) return;
    const source = context.createBufferSource();
    source.buffer = buffer;
    source.playbackRate.value = rate;
    source.loop = loop;
    const volume = context.createGain(), stereo = context.createStereoPanner();
    volume.gain.value = gain;
    stereo.pan.value = clamp(pan, -1, 1);
    source.connect(volume).connect(stereo).connect(bus);
    sources.add(source);
    source.onended = () => sources.delete(source);
    source.start();
    return source;
  }

  function clack(delay = 0, pitch = 1800, volume = .13) {
    const time = context.currentTime + delay;
    const source = context.createBufferSource(), filter = context.createBiquadFilter(), env = context.createGain();
    source.buffer = noise;
    filter.type = "bandpass";
    filter.frequency.value = pitch;
    filter.Q.value = 1.8;
    env.gain.setValueAtTime(volume, time);
    env.gain.exponentialRampToValueAtTime(.0001, time + .11);
    source.connect(filter).connect(env).connect(bus);
    source.start(time);
  }

  function event(e: Cue) {
    switch (e.type) {
      case "air": play("plane", .68, 1.12); break;
      case "burst": play("blast", e.power > 7 ? .47 : .76, .87 + Math.random() * .28, e.point.x / 28); break;
      case "fire":
        play("shot", [.63, .86, 1][e.weapon], [1.22, 1, .79][e.weapon] + Math.random() * .045);
        clack(.045, 3900);
        if (e.weapon) { clack(.28, 1800, .25); clack(.39, 960, .31); }
        break;
      case "tracer":
        if (e.team !== "self") play("shot", e.team === "enemy" ? .15 : .22, 1 + Math.random() * .19, e.from.x / 10);
        break;
      case "reload": case "swap": case "throw": clack(0, 1400, .35); clack(.14, 3100); break;
      case "ready": clack(0, 880, .55); clack(.08, 2600, .37); break;
      case "hurt": case "breach": clack(0, 435, 1); break;
      case "hit": if (e.via !== "ally") clack(.038, e.head ? 5100 : 2250, .41); break;
    }
  }

  function setActive(value: boolean) {
    active = value;
    if (!active) {
      sources.forEach(s => s.stop());
      ambience = undefined;
      void context.suspend();
    } else {
      void context.resume();
      ambience ??= play("field", .48, 1, 0, true);
    }
  }

  for (const name of samples) {
    void fetch(asset("./" + name + ".mp3")).then(r => r.arrayBuffer()).then(b => context.decodeAudioData(b))
      .then(buffer => {
        buffers.set(name, buffer);
        if (active && name === "field") ambience = play("field", .48, 1, 0, true);
      }).catch(() => { /* An unavailable sound must not interrupt a round. */ });
  }
  return {event, setActive, volume(value: number) { bus.gain.value = value; }};
}
