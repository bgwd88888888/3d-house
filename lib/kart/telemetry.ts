import { CHAIN_WINDOW, MINI_CHARGE, SUPER_CHARGE, type Cue } from "./drive";
import { LAPS } from "./grid";
import { ghostDelta, rank, sampleGhost, type Race, type Trace } from "./race";
import { angle, clamp } from "./track";

export const messages: Partial<Record<Cue, string>> = {
  launch: "完美起步", cell: "氮气 +50%", wall: "撞击护栏", jump: "腾空 · 按漂移键做特技",
  trick: "空中特技", land: "落地喷射", nitro: "氮气爆发", empty: "氮气不足",
  mini: "出弯小喷", superMini: "强力小喷", pad: "加速带", lap: "最后一圈", reset: "已回到赛道",
  strike: "命中对手", damaged: "受到攻击", blocked: "护盾格挡", noTarget: "射程内无目标",
  shield: "护盾开启", pulse: "脉冲释放", overdrive: "超频加速", seeker: "追踪弹发射",
};

export function telemetry(race: Race, message: string, trace?: Trace) {
  const { track, player, time } = race;
  const order = rank(race.cars);
  const map = track.outline;
  const position = track.at(player.distance);
  const turn = angle(track.at(player.distance + Math.max(32, player.speed * 1.32)).heading - position.heading);
  const gap = trace && ghostDelta(trace, player.distance, time);
  const delta = gap === undefined ? undefined : Math.round(gap * 100) / 100 || 0;
  const ghost = trace && sampleGhost(trace, time);
  const marker = ghost && track.at(ghost.distance);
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
    ghost: marker && { x: map.x + marker.x * map.scale, y: map.z + marker.z * map.scale },
    position: order.indexOf(player) + 1, progress: clamp(player.distance / track.length / LAPS, 0, 1),
    turn: Math.abs(turn) > 0.56 ? turn : 0, damage: player.contact > 0.35, heading: position.heading,
    countdown: time < 0 ? String(Math.ceil(-time)) : time < 0.76 ? "GO!" : "", delta,
    message: message || (player.slipstream > 0.49 ? "尾流加速" : ""),
    inventory: inventory && {
      item: inventory.item, shield: inventory.shield - Math.max(0, time), incoming: race.battle!.incoming(0),
      strikes: inventory.strikes,
    },
    sector: time - race.splitAt < 1.55 && race.sector % 3 ? race.sector % 3 : 0, split: race.split,
    order: order.map(car => {
      const p = track.at(car.distance);
      return {
        id: car.id, x: map.x + p.x * map.scale, y: map.z + p.z * map.scale,
        color: car.paint, gap: car.distance - player.distance, finish: car.finish,
      };
    }),
  };
}

export type Telemetry = ReturnType<typeof telemetry>;
