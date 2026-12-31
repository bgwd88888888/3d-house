import { courseHint } from "./courseHints";
import { CHAIN_WINDOW, DOUBLE_WINDOW, MINI_CHARGE, SUPER_CHARGE, type Cue } from "./drive";
import { DRIVERS, LAPS } from "./grid";
import { ghostDelta, rank, sampleGhost, type Race, type Trace } from "./race";
import { canEnter, gateRequirement } from "./shortcut";
import { clamp, wrap } from "./track";
import { upcomingTurns } from "./turns";

export const messages: Partial<Record<Cue, string>> = {
  shortcut: "切入近道", launch: "完美起步", cell: "氮气 +50%", wall: "撞击护栏", jump: "腾空 · 按漂移键做特技",
  barrel: "螺旋翻滚", leap: "飞越断桥 · 点漂移翻转",
  airMini: "空喷", landingMini: "落地小喷", trick: "空中特技", land: "落地喷射", nitro: "氮气爆发", empty: "氮气不足",
  mini: "出弯小喷", superMini: "强力小喷", pad: "加速带", lap: "最后一圈", reset: "已回到赛道",
  clean: "完美过弯 · 氮气 +10%", apex: "极限贴弯 · 氮气 +18%",
  double: "出弯双喷", nitroDouble: "氮气双喷",
  hoop: "穿环 · 氮气 +35%", bullseye: "精准落地 · 强力喷射", lantern: "灯阵点亮 · 氮气 +32%",
  smash: "击破 · 氮气 +18%", hazard: "撞到障碍 · 减速", helix: "磁轨加速",
  strike: "命中对手", damaged: "受到攻击", blocked: "护盾格挡", noTarget: "射程内无目标",
  shield: "护盾开启", pulse: "脉冲释放", overdrive: "超频加速", seeker: "追踪弹发射",
};

export function telemetry(race: Race, message: string, trace?: Trace) {
  const { track, player, time } = race;
  const order = rank(race.cars);
  const map = track.outline;
  const position = track.at(player.distance, player.shortcut);
  const cut = track.nextCut(player.distance);
  const active = player.shortcut ? track.branchAt(player.distance) : undefined;
  const entry = cut ? Math.ceil(cut.start - wrap(player.distance, track.length)) : 0;
  const { turn, following } = player.shortcut ? upcomingTurns({ at: d => track.look(player, d) }, 0, player.speed)
    : upcomingTurns(track, player.distance, player.speed);
  const gap = trace && ghostDelta(trace, player.distance, time);
  const delta = gap === undefined ? undefined : Math.round(gap * 100) / 100 || 0;
  const ghost = trace && sampleGhost(trace, time, track);
  const marker = ghost && track.at(ghost.distance, ghost.shortcut);
  const drift = player.driftCharge;
  const lap = player.laps.length + 1;
  const inventory = race.battle?.slots[0];
  return {
    time, lap: Math.min(lap, LAPS), lapTime: time - player.lapStart,
    bestLap: Math.min(...player.laps), speed: Math.round(Math.abs(player.speed) * 3.6), reverse: player.speed < -0.5,
    nitro: player.nitro, turbo: player.boostTime || player.miniTime, draft: player.slipstream,
    boostLeft: player.boostTime, queued: player.queuedBoost,
    canChain: player.nitro >= 1 && player.boostTime > 0 && player.boostTime <= CHAIN_WINDOW,
    drift: clamp(drift / MINI_CHARGE, 0, 1),
    extra: clamp((drift - MINI_CHARGE) / (SUPER_CHARGE - MINI_CHARGE), 0, 1),
    miniReady: player.height > 0 ? !player.airBoost ? "空喷" : "" :
      player.landing > 0 ? "落地喷" : player.doubleWindow > 0 ? "双喷" : "",
    doubleWindow: player.doubleWindow / DOUBLE_WINDOW, doubleBoost: player.doubleTime > 0,
    ghost: marker && { x: map.x + marker.x * map.scale, y: map.z + marker.z * map.scale },
    position: order.indexOf(player) + 1, progress: clamp(player.distance / track.length / LAPS, 0, 1),
    fork: cut && entry > 0 && entry <= 200 ? {
      entry, side: cut.side, name: cut.name, requirement: gateRequirement(cut), open: canEnter(cut, player, track.length),
    } : undefined,
    shortcut: player.shortcut, branch: active?.name,
    elevation: Math.round(position.y), grade: Math.round(100 * position.grade / Math.sqrt(1 - position.grade ** 2)),
    turn, following, damage: player.contact > 0.35, heading: position.heading + player.yaw,
    countdown: time < 0 ? String(Math.ceil(-time)) : time < 0.76 ? "GO!" : "", delta,
    message: message || courseHint(track, player) || (player.slipstream > 0.49 ? "尾流加速" : ""),
    inventory: inventory && {
      item: inventory.item, shield: inventory.shield - Math.max(0, time), incoming: race.battle!.incoming(0),
      strikes: inventory.strikes,
    },
    sector: time - race.splitAt < 1.55 && race.sector % 3 ? race.sector % 3 : 0, split: race.split,
    order: order.map(car => {
      const p = track.at(car.distance, car.shortcut);
      return {
        id: car.id, self: car === player, name: race.entrants?.[car.id]?.name ?? DRIVERS[car.id].name,
        x: map.x + p.x * map.scale, y: map.z + p.z * map.scale,
        color: car.paint, gap: car.distance - player.distance, finish: car.finish,
      };
    }),
  };
}

export type Telemetry = ReturnType<typeof telemetry>;
