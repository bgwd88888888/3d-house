import { RaceAudio } from "./audio";
import { DT, type Cue } from "./drive";
import { frameDelta, FrameRate, RenderClock } from "./frameRate";
import { Haptics } from "./haptics";
import { RaceInput } from "./input";
import type { LiveDrive } from "./online/liveDrive";
import { Race, raceResult, type RaceOptions, type Result, type Trace } from "./race";
import { loadRecord, saveResult } from "./records";
import { Stage } from "./render/stage";
import { assistModes, hapticModes, qualityModes, steeringModes, type KartSettings } from "./settings";
import { messages, telemetry, type Telemetry } from "./telemetry";
import type { Track } from "./track";

export type Finish = Result & ReturnType<typeof saveResult>;

export class KartEngine {
  readonly stage: Stage;
  readonly input = new RaceInput();
  private audio = new RaceAudio();
  private haptics = new Haptics();
  private race?: Race;
  private live?: LiveDrive;
  private trace?: Trace;
  private elapsed = 0;
  private stamp?: number;
  private renderClock = new RenderClock();
  private playedCues = 0;
  private hudAt = 0;
  private msg: { text: string; until: number } = { text: "", until: 0 };
  private frame = 0;
  private rate = new FrameRate();
  private paused = false;
  private padAvailable = true;
  private sound = true;
  private testing = false;
  private onUpdate: (stats: Telemetry) => void;
  private onFinish: (result: Finish) => void;

  constructor(canvas: HTMLCanvasElement, update: (stats: Telemetry) => void, finish: (result: Finish) => void,
    private readonly reportRate: (fps: number | undefined) => void) {
    this.stage = new Stage(canvas);
    this.onUpdate = update;
    this.onFinish = finish;
    this.frame = requestAnimationFrame(this.tick);
  }

  resetFrameClock() {
    this.stamp = undefined;
    this.renderClock.reset();
    this.reportRate(undefined);
  }

  showroom(track: Track, kart: number, scheme: number, racer: number, podium = false) {
    this.race = undefined;
    this.live = undefined;
    if (!this.testing) this.audio.fade();
    this.paused = false;
    this.input.clear();
    this.stage.garage(track, kart, scheme, podium, racer);
    this.resetFrameClock();
  }

  start(options: RaceOptions, racer: number, live?: LiveDrive) {
    this.input.clear();
    this.paused = false;
    if (this.testing) this.testJets(false);
    this.race = new Race(options);
    this.playedCues = 0;
    this.live = live;
    const record = live ? undefined : loadRecord(options.track.circuit.id, options.mode);
    this.trace = options.mode === "trial" ? record?.trace : undefined;
    this.stage.start(this.race, this.trace, racer);
    this.resetFrameClock();
    this.elapsed = this.hudAt = 0;
    this.msg = { text: "", until: -4 };
    if (this.sound) {
      this.audio.enable();
      this.audio.play("tick");
    }
    this.onUpdate(telemetry(this.race, "", this.trace));
    return record;
  }

  configure(settings: KartSettings) {
    this.haptics.gain = hapticModes[settings.haptics].gain;
    this.input.assist = assistModes[settings.assist].strength;
    this.input.sensitivity = steeringModes[settings.steering].gain;
    if (this.stage.setQuality(qualityModes[settings.quality].mode)) this.resize();
  }

  testJets(active: boolean) {
    this.testing = active;
    this.stage.testJets(active);
    if (active && this.sound) {
      this.audio.enable();
      this.audio.test();
    } else this.audio.fade();
  }

  setSound(enabled: boolean) {
    this.sound = enabled;
    if (enabled && this.race && !this.paused) this.audio.enable();
    if (this.testing) this.testJets(true);
    if (!enabled) this.audio.suspend();
  }

  pause(value: boolean) {
    this.paused = value;
    if (value) this.live?.release();
    this.input.clear();
    this.resetFrameClock();
    if (value) this.audio.suspend();
    else if (this.sound) this.audio.enable();
  }

  switchCamera() {
    const camera = this.stage.camera;
    this.msg = { text: camera.cycle(), until: (this.race?.time ?? 0) + 0.92 };
  }

  resetCar() {
    if (this.paused) return;
    if (this.live) this.live.reset();
    else this.race?.resetCar();
  }

  private feedback(cue: Cue, time: number) {
    if (this.input.auto) this.haptics.play(cue);
    if (this.sound) this.audio.play(cue);
    const text = messages[cue];
    if (text) this.msg = { text, until: time + (cue === "lap" ? 1.6 : 0.86) };
  }

  private draw(now: number, race?: Race, rear = false) {
    const dt = this.renderClock.advance(now);
    if (dt === undefined) return;
    this.stage.draw(dt, race, rear);
    if (race) {
      race.events.length = 0;
      this.playedCues = 0;
    }
    const fps = this.rate.sample(now, dt === 0);
    if (fps !== undefined) this.reportRate(fps);
  }

  private tick = (now: number) => {
    this.frame = requestAnimationFrame(this.tick);
    const race = this.race;
    if (this.paused || document.hidden) return;
    if (!race || (race.player.finish && !this.live)) {
      this.draw(now, race);
      return;
    }
    const dt = frameDelta(now, this.stamp);
    this.stamp = now;
    const input = this.input.read(this.controller());
    if (this.live) {
      this.live.update(race, input, dt, now);
      this.input.consumeTaps();
    } else {
      this.elapsed += dt;
      if (this.elapsed >= DT) this.input.consumeTaps();
      while (this.elapsed >= DT) {
        race.step(input);
        this.elapsed -= DT;
      }
    }
    if (race.battle) {
      race.events.push(...race.battle.events);
      race.battle.events.length = 0;
    }
    // Keep cues for the next visible frame, but play sound and haptics only once.
    for (let i = this.playedCues; i < race.events.length; i++) this.feedback(race.events[i], race.time);
    if (this.sound && !race.player.finish) this.audio.mix(race.player, input.gas);
    if (this.live && race.events.includes("finish", this.playedCues)) this.audio.fade();
    this.playedCues = race.events.length;
    this.draw(now, race, this.input.rear);
    if (now >= this.hudAt || race.player.finish) {
      const msg = race.time <= this.msg.until ? this.msg.text : "";
      this.onUpdate(telemetry(race, this.live?.status || msg, this.trace));
      this.hudAt = now + 1000 / 32;
    }
    if (race.player.finish && !this.live) {
      this.audio.fade();
      const result = raceResult(race);
      const record = saveResult(race.track.circuit.id, race.mode, result, race.trace);
      this.onFinish({ ...result, ...record });
    }
  };

  private controller() {
    if (!this.padAvailable) return;
    try {
      return navigator.getGamepads?.().find(pad => pad?.mapping === "standard") ?? undefined;
    } catch {
      this.padAvailable = false;
    }
  }

  resize() {
    this.stage.resize();
    if (this.paused || this.race?.player.finish) this.stage.draw(0, this.race);
  }

  dispose() {
    cancelAnimationFrame(this.frame);
    this.audio.dispose();
    this.stage.dispose();
  }
}
