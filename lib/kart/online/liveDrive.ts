import { drive, DT, type Cue } from "../drive";
import { NEUTRAL, type Controls } from "../grid";
import { NO_PET } from "../pets";
import type { Race } from "../race";
import { clamp, lerp } from "../track";
import type { Command, Frame } from "./protocol";

interface Sample {
  at: number;
  seq: number;
  controls: Controls;
}

export class LiveDrive {
  private frame?: Frame;
  private fresh = false;
  private age = 0;
  private elapsed = 0;
  private seq = 0;
  private sent: Sample[] = [];
  private held = NEUTRAL;
  private delay = 0;
  private cues: Cue[] = [];
  private departed: number[] = [];
  private last?: Sample;

  constructor(private send: (command: Command) => void) {}

  receive(frame: Frame) {
    this.frame = frame;
    this.fresh = true;
    this.age = 0;
    this.cues.push(...frame.cues);
    if (this.cues.length > 24) this.cues.splice(0, this.cues.length - 24);
  }

  reset() {
    this.send({ type: "reset" });
  }

  takeOver(slot: number) {
    this.departed.push(slot);
  }

  release() {
    this.send({ type: "input", seq: ++this.seq, controls: NEUTRAL });
    this.sent.length = 0;
    this.held = NEUTRAL;
    this.last = undefined;
  }

  private sample(controls: Controls, now: number) {
    const previous = this.last;
    if (previous && now - previous.at < 100) {
      const last = previous.controls;
      if (last.gas === controls.gas && last.brake === controls.brake && last.drift === controls.drift &&
          last.boost === controls.boost && last.mini === controls.mini &&
          (last.steer === controls.steer || now - previous.at < 16)) return;
    }
    this.last = { at: now, seq: ++this.seq, controls };
    this.send({ type: "input", seq: this.seq, controls });
    this.sent.push(this.last);
    if (this.sent.length > 32) this.sent.shift();
  }

  private reconcile(race: Race, frame: Frame, now: number) {
    const { player } = race;
    const { distance, offset, yaw, shortcut } = player;
    Object.assign(player, frame.player);
    race.time = frame.time;
    race.events.push(...this.cues.splice(0));
    const acknowledged = this.sent.find(input => input.seq === frame.ack);
    if (acknowledged) {
      // Subtract time spent on the server so a held key does not add 100ms of jitter.
      const roundTrip = (now - acknowledged.at) / 1000 - (frame.time - frame.inputAt);
      this.delay = lerp(this.delay, clamp(roundTrip, 0, 0.18), 0.2);
      this.held = acknowledged.controls;
      this.sent = this.sent.filter(input => input.seq > frame.ack);
    }
    if (frame.time < 0 || player.finish) return;

    // Reapply only the controls the host has not processed yet. The host owns laps and contacts.
    let controls = this.held;
    let index = 0;
    for (let n = Math.round(this.delay / DT); n > 0; n--) {
      const time = now - n * DT * 1000;
      while (index < this.sent.length && this.sent[index].at <= time) controls = this.sent[index++].controls;
      race.time += DT;
      drive(race.track, player, controls, 1, [], race.time);
    }
    if (player.shortcut === shortcut && Math.abs(player.distance - distance) < 5 &&
        Math.abs(player.offset - offset) < 1.8 && !player.invulnerable && !player.contact) {
      player.distance = lerp(distance, player.distance, 0.42);
      player.offset = lerp(offset, player.offset, 0.42);
      player.yaw = lerp(yaw, player.yaw, 0.42);
    }
  }

  update(race: Race, input: Controls, dt: number, now: number) {
    // A disconnect can arrive before the first frame. Keep grid slots stable for AI takeover.
    if (this.departed.length && race.entrants) {
      for (const slot of this.departed.splice(0)) {
        const entry = race.entrants[slot];
        if (entry && slot !== race.player.id) race.entrants[slot] = { ...entry, ai: true, pet: NO_PET };
      }
    }
    const frame = this.frame;
    if (!frame) return;
    if (!frame.player.finish) this.sample(input, now);
    if (this.fresh) {
      this.reconcile(race, frame, now);
      this.fresh = false;
    }
    this.age += dt;
    if (this.age > 0.25) return;
    this.elapsed += dt;
    while (this.elapsed >= DT) {
      if (frame.time >= 0 && !race.player.finish) drive(race.track, race.player, input, 1, [], race.time + DT);
      race.time += DT;
      this.elapsed -= DT;
    }

    const weight = 1 - Math.exp(-dt * 24);
    for (const car of race.cars) {
      if (car === race.player) continue;
      const next = frame.cars[car.id];
      const travel = next.speed * Math.cos(next.yaw) * (Math.min(this.age, 0.1) + this.delay);
      const target = race.track.advance(next.distance, travel, next.shortcut);
      const snap = next.shortcut !== car.shortcut || Math.abs(target - car.distance) > 12 || next.finish;
      const amount = snap ? 1 : weight;
      const distance = lerp(car.distance, next.finish ? next.distance : target, amount);
      const offset = lerp(car.offset, next.offset, amount);
      const yaw = lerp(car.yaw, next.yaw, amount);
      const height = lerp(car.height, next.height, amount);
      const trickPhase = next.trick ? lerp(car.trickPhase, next.trickPhase, amount) : 0;
      Object.assign(car, next, { distance, offset, yaw, height, trickPhase });
    }
  }

  get status() {
    if (!this.frame) return "等待其他车手加载赛道…";
    if (this.age > 1) return "等待网络恢复…";
    if (this.frame.player.finish) return "已经冲线 · 等待其他车手 " + this.frame.remaining + "s";
    return this.frame.remaining <= 45 ? "距离结算 " + this.frame.remaining + "s" : "";
  }
}
