import { DT } from "../../lib/kart/drive";
import { DRIVERS } from "../../lib/kart/grid";
import { canStart, type Command, type Course, type Lobby, type Score, type Update } from "../../lib/kart/online/protocol";
import { Match } from "./match";

export interface Peer {
  send: (update: Update) => void;
  reject: (message: string) => void;
  readonly latency?: number | null;
}

interface Member {
  peer: Peer;
  driver: Lobby["members"][number];
  loaded: boolean;
  slot: number;
}

export class KartRoom {
  private members: Member[] = [];
  private course: Course = { track: 0, level: 1 };
  private match?: Match;
  private loadingUntil = 0;
  private tickAt = 0;
  private broadcastAt = 0;
  private results?: Score[];

  private lobby(notice?: string) {
    const members = this.members.map(member => member.driver);
    this.members.forEach(({ peer }, slot) => {
      peer.send({ type: "lobby", slot, members, ...this.course, results: this.results, notice });
    });
  }

  private reset(notice?: string) {
    this.match = undefined;
    this.loadingUntil = 0;
    this.members.forEach(member => { member.driver.ready = member.loaded = false; });
    this.lobby(notice);
  }

  broadcastLatency() {
    if (!this.members.length) return;
    // Lobby seats compact when a player leaves. A running race retains the grid.
    const values = Array<number | null>(this.match?.race.entrants?.length ?? this.members.length).fill(null);
    this.members.forEach(({ peer, slot }, index) => {
      values[this.match ? slot : index] = peer.latency ?? null;
    });
    for (const { peer } of this.members) peer.send({ type: "latency", values });
  }

  leave(peer: Peer) {
    const index = this.members.findIndex(m => m.peer === peer);
    if (index < 0) return;
    const [left] = this.members.splice(index, 1);
    if (!this.members.length) {
      this.results = undefined;
      this.reset();
    } else if (this.loadingUntil) this.reset("有车手在加载时离开，请重新准备。");
    else if (this.match) {
      this.match.takeOver(left.slot);
      for (const { peer } of this.members) peer.send({ type: "takeover", slot: left.slot });
    } else this.lobby();
  }

  receive(peer: Peer, command: Command, now: number) {
    const member = this.members.find(m => m.peer === peer);
    if (!member) {
      if (command.type !== "join") return peer.reject("请先加入房间。");
      if (this.match) return peer.reject("比赛正在进行，下一场开始前可以重新加入。");
      if (this.members.length >= DRIVERS.length) return peer.reject("房间已满，最多 8 位车手。");
      if (this.members.some(m => m.driver.name === command.driver.name)) return peer.reject("昵称已被使用，请换一个。");
      this.members.push({ peer, driver: { ...command.driver, ready: false }, loaded: false, slot: -1 });
      return this.lobby();
    }
    if (this.match) {
      const { slot } = member;
      if (this.loadingUntil) {
        if (command.type !== "loaded") return;
        member.loaded = true;
        if (this.members.every(m => m.loaded)) {
          this.loadingUntil = 0;
          this.tickAt = this.broadcastAt = now;
        }
      } else if (command.type === "input") this.match.input(slot, command);
      else if (command.type === "reset") this.match.race.resetCar(this.match.race.cars[slot]);
      return;
    }
    const host = member === this.members[0];
    if (command.type === "ready" && !host) {
      member.driver.ready = command.ready;
      this.lobby();
    } else if (command.type === "course" && host) {
      this.course = command.course;
      this.reset("赛道或难度已更新，请重新准备。");
    } else if (command.type === "start" && host && canStart(this.members.map(m => m.driver))) {
      const entrants = this.members.map(m => m.driver);
      this.results = undefined;
      this.match = new Match(this.course, entrants);
      this.loadingUntil = now + 30000;
      this.members.forEach((m, slot) => {
        m.slot = slot;
        m.peer.send({ type: "load", slot, entrants, ...this.course });
      });
    }
  }

  tick(now: number) {
    if (!this.match) return;
    if (this.loadingUntil) {
      if (now >= this.loadingUntil) this.reset("赛道加载超时，请检查网络并重新准备。");
      return;
    }
    // Preserve fixed-step physics and limit catch-up after machine sleep.
    this.tickAt = Math.max(this.tickAt, now - 200);
    let done = false;
    while (now - this.tickAt >= DT * 1000 && !done) {
      done = this.match.step();
      this.tickAt += DT * 1000;
    }
    if (now < this.broadcastAt && !done) return;
    this.broadcastAt = now + 1000 / 20;
    const frames = this.match.frames();
    for (const { peer, slot } of this.members) peer.send(frames[slot]);
    if (done) {
      this.results = this.match.scores();
      this.reset();
    }
  }
}
