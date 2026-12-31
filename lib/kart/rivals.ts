import { angle, clamp, lerp, type Track } from "./track";
import { KARTS, type Controls, type Driver } from "./grid";
import { courseLine, forkChoice, styles } from "./rivalStyle";
import { canEnter } from "./shortcut";
import { cancelDrift, DT, type Cue } from "./drive";

const MASTER_PACE = 1.064;

function paceFactor(level: number, gap: number) {
  if (level === 0) return 0.77;
  if (level === 2) return MASTER_PACE;
  // Only adjust the professional driver's target speed. Acceleration and traction still apply.
  return clamp(0.95 + gap * (MASTER_PACE - 0.95) / 52, 0.87, MASTER_PACE);
}

export function raceLine(track: Track, car: Driver, field: Driver[], level: number, committed?: boolean) {
  const { distance, speed, id, offset } = car;
  const style = styles[id];
  const here = track.at(distance, car.shortcut);
  const near = track.look(car, Math.max(12, speed * 0.46));
  const far = track.look(car, Math.max(28, speed * 1.08));
  const curve = angle(near.heading - here.heading);
  const turn = angle(far.heading - near.heading);
  const error = Math.sin(id * 19 + distance * 0.025) * (1.3 - 0.43 * level);
  let lane = clamp(style.apex * curve - 1.8 * turn, -3.5, 3.5) + Math.sin(id * 7.7) * 1.75 + error;
  lane = courseLine(track, car, lane, level);
  if (!car.shortcut) for (const item of track.features) {
    const ahead = (item.distance - distance + 3 * track.length) % track.length;
    if (ahead <= 42 && (id === 5 || (id + Math.floor(item.distance)) % 5 !== 0)) {
      lane += (item.offset - lane) * (1 - ahead / 55);
    }
  }
  if (id && level && !car.shortcut) for (const ramp of track.stunts) {
    if (!ramp.side) continue;
    const ahead = ramp.at - distance % track.length;
    if (ahead <= 0 || ahead > 84) continue;
    const attack = id === 5 || (Math.round(ramp.at) + id + car.laps.length) % 4 < level;
    if (attack) lane = lerp(lane, ramp.side * ramp.width * 0.63, clamp((84 - ahead) / 54, 0, 1));
  }
  for (const rival of field) {
    const gap = rival.distance - distance;
    if (rival.shortcut === car.shortcut && rival !== car && gap > 0 && gap < style.pass && Math.abs(rival.offset - lane) < 2.8) {
      const pass = Math.abs(rival.offset) > 3 ? -Math.sign(rival.offset) : Math.sign(offset - rival.offset) || 1;
      lane = rival.offset + 3.2 * pass;
    }
  }
  const cut = track.nextCut(distance);
  const entry = cut ? cut.start - distance % track.length : Infinity;
  let attackGate = false;
  let entering = false;
  if (cut && !car.shortcut && entry > 0 && entry < 126) {
    const attempt = committed ?? forkChoice(track, car, field, level);
    const open = canEnter(cut, car, track.length);
    attackGate = attempt && !!cut.speed && !open;
    entering = attempt && open;
    lane = entering ? cut.shift : 0;
  }
  const width = track.clearance(distance, here.width, Math.sign(lane), car.shortcut);
  const approach = entering && entry < 76;
  const margin = approach ? 1.65 : 2.4;
  const target = clamp(lane, -width + margin, width - margin);
  const demand = (target - offset) * (approach ? 0.19 : 0.105) + curve * 0.76 - car.yaw * 2.15;
  const danger = Math.max(Math.abs(turn), Math.abs(curve));
  const top = KARTS[car.model].top;
  const targetSpeed = lerp(top, KARTS[field[0].model].top, 0.85);
  const goal = (targetSpeed - id * 0.47 + Math.sin(id * 42) * 1.1) * paceFactor(level, field[0].distance - distance);
  const pace = (goal - Math.max(0, danger - 0.3) * (12 - level * 2)) / top;
  const steer = clamp(demand, -1, 1);
  const drift = car.height ? !car.trick && car.airTime > 0.17 && id % 4 !== 1 :
    Math.abs(curve) > style.drift && speed > 22 && Math.abs(offset) < 6 &&
    (car.drift ? Math.sign(curve) === car.drift && car.driftTime < 1.35 : Math.sign(demand) === Math.sign(curve));
  const chain = id > 0 && level > 0 && car.doubleWindow > 0 && car.doubleWindow < 0.36 &&
    Math.abs(steer) < 0.24 && danger < 0.42 && (level === 2 || id % 2 === 1);
  const input: Controls = {
    steer, drift: drift || chain, gas: true, brake: false,
    boost: car.nitro >= 1 && !car.boostTime && (attackGate || !car.miniTime && danger < style.boost),
    mini: id > 0 && level > 0 && (car.landing > 0 || (car.airTime > 0.22 && !car.airBoost && (level === 2 || id === 5))),
  };
  return { input, pace };
}

export function draft(car: Driver, field: Driver[]) {
  const slip = car.speed > 19 && field.some(other => {
    const gap = other.distance - car.distance;
    return car.shortcut === other.shortcut && gap > 3 && gap < 19 && Math.abs(car.offset - other.offset) < 1.75 && !other.finish;
  });
  car.slipstream = clamp(car.slipstream + DT * (slip ? 1.4 : -0.85), 0, 1);
  if (slip) car.nitro += DT * 0.115;
}

export function resolveContacts(field: Driver[], events: Cue[], cues?: Cue[][]) {
  for (let i = 0; i < field.length; i++) {
    const a = field[i];
    if (a.finish || a.invulnerable) continue;
    for (let j = i + 1; j < field.length; j++) {
      const b = field[j];
      const gap = a.distance - b.distance;
      const side = a.offset - b.offset;
      if (b.shortcut !== a.shortcut || b.finish || b.invulnerable || Math.abs(gap) >= 3.05 || Math.abs(side) >= 2.14 || Math.abs(a.height - b.height) > 1.3) continue;
      const sign = Math.sign(side) || 1;
      const overlap = (2.14 - Math.abs(side)) * 0.23;
      a.offset += sign * overlap;
      b.offset -= sign * overlap;
      if (a.bump || b.bump) continue;
      const behind = gap > 0 ? b : a;
      const ahead = gap > 0 ? a : b;
      if (behind.speed > ahead.speed) {
        const impulse = (behind.speed - ahead.speed) * 0.43;
        behind.speed -= impulse;
        ahead.speed += impulse;
        if (impulse > 9) cancelDrift(behind);
      }
      a.push = sign * 5;
      b.push = -sign * 5;
      a.bump = b.bump = 0.12;
      if (cues) {
        cues[a.id].push("bump");
        cues[b.id].push("bump");
      } else if (i === 0) events.push("bump");
    }
  }
}
