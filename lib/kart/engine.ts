import { RaceAudio } from "./audio";
import { DT, type Cue } from "./drive";
import { RaceInput } from "./input";
import { Race, raceResult, type RaceOptions, type Result, type Trace } from "./race";
import { loadRecord, saveResult } from "./records";
import { Stage } from "./render/stage";
import { messages, telemetry, type Telemetry } from "./telemetry";
import type { Track } from "./track";

export type Finish = Result & ReturnType<typeof saveResult>;

export class KartEngine {
  readonly stage: Stage;
  readonly input = new RaceInput();
  private audio = new RaceAudio();
  private race?: Race;
  private trace?: Trace;
  private elapsed = 0;
  private stamp = 0;
  private hudAt = 0;
  private msg: { text: string; until: number } = { text: "", until: 0 };
  private frame = 0;
  private paused = false;
  private padAvailable = true;
  private sound = true;
  music = true;
  private onUpdate: (stats: Telemetry) => void;
  private onFinish: (result: Finish) => void;

  constructor(canvas: HTMLCanvasElement, update: (stats: Telemetry) => void, finish: (result: Finish) => void) {
    this.stage = new Stage(canvas);
    this.onUpdate = update;
    this.onFinish = finish;
    this.frame = requestAnimationFrame(this.tick);
  }

  showroom(track: Track, kart: number, scheme: number, podium = false) {
    this.race = undefined;
    this.audio.fade();
    this.paused = false;
    this.input.clear();
    this.stage.garage(track, kart, scheme, podium);
    this.stamp = 0;
  }

  start(options: RaceOptions) {
    this.input.clear();
    this.paused = false;
    this.race = new Race(options);
    const record = loadRecord(options.track.circuit.id, options.mode);
    this.trace = options.mode === "trial" ? record?.trace : undefined;
    this.stage.start(this.race, this.trace);
    this.stamp = this.elapsed = this.hudAt = 0;
    this.msg = { text: "", until: -4 };
    if (this.sound) {
      this.audio.enable();
      this.audio.play("tick");
    }
    this.onUpdate(telemetry(this.race, "", this.trace));
    return record;
  }

  setSound(enabled: boolean) {
    this.sound = enabled;
    if (enabled && this.race && !this.paused) this.audio.enable();
    if (!enabled) this.audio.suspend();
  }

  pause(value: boolean) {
    this.paused = value;
    this.input.clear();
    this.stamp = 0;
    if (value) this.audio.suspend();
    else if (this.sound) this.audio.enable();
  }

  switchCamera() {
    const camera = this.stage.camera;
    camera.mode = camera.mode === "chase" ? "close" : camera.mode === "close" ? "wide" : "chase";
    this.msg = { text: { chase: "追车视角", close: "近景视角", wide: "远景视角" }[camera.mode], until: (this.race?.time ?? 0) + 0.92 };
  }

  resetCar() {
    if (!this.paused) this.race?.resetCar();
  }

  private feedback(cue: Cue, time: number) {
    if (this.sound) this.audio.play(cue);
    const text = messages[cue];
    if (text) this.msg = { text, until: time + (cue === "lap" ? 1.6 : 0.86) };
  }

  private tick = (now: number) => {
    this.frame = requestAnimationFrame(this.tick);
    const race = this.race;
    if (this.paused) return;
    if (!race && this.stamp && now - this.stamp < 1000 / 32) return;
    const dt = this.stamp ? Math.min((now - this.stamp) / 1000, 0.15) : 0;
    this.stamp = now;
    if (!race || race.player.finish) {
      this.stage.draw(dt, race);
      return;
    }
    this.elapsed += dt;
    const input = this.input.read(this.controller());
    if (this.elapsed >= DT) this.input.consumeTaps();
    while (this.elapsed >= DT) {
      race.step(input);
      this.elapsed -= DT;
    }
    if (race.battle) {
      race.events.push(...race.battle.events);
      race.battle.events.length = 0;
    }
    for (const event of race.events) this.feedback(event, race.time);
    if (this.sound) this.audio.mix(race.player, input.gas, this.music && race.time >= 0);
    this.stage.draw(dt, race, this.input.rear);
    race.events.length = 0;
    if (now >= this.hudAt || race.player.finish) {
      const msg = race.time <= this.msg.until ? this.msg.text : "";
      this.onUpdate(telemetry(race, msg, this.trace));
      this.hudAt = now + 1000 / 32;
    }
    if (race.player.finish) {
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
