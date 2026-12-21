import { angle, clamp, type Track } from "./track";
import { KARTS, type Controls, type Driver } from "./grid";
import { cancelDrift, DT, type Cue } from "./drive";

const MASTER_PACE = 1.064;

function paceFactor(level: number, gap: number) {
  if (level === 0) return 0.77;
  if (level === 2) return MASTER_PACE;
  // Only adjust the professional driver's target speed. Acceleration and traction still apply.
  return clamp(0.95 + gap * (MASTER_PACE - 0.95) / 52, 0.87, MASTER_PACE);
}

export function raceLine(track: Track, car: Driver, field: Driver[], level: number) {
  const { distance, speed, id, offset } = car;
  const here = track.at(distance);
  const near = track.at(distance + Math.max(12, speed * 0.46));
  const far = track.at(distance + Math.max(28, speed * 1.08));
  const curve = angle(near.heading - here.heading);
  const turn = angle(far.heading - near.heading);
  const error = Math.sin(id * 19 + distance * 0.025) * (1.3 - 0.43 * level);
  let lane = clamp(3.5 * curve - 1.8 * turn, -3.5, 3.5) + Math.sin(id * 7.7) * 1.75 + error;
  for (const item of track.features) {
    const ahead = (item.distance - distance + 3 * track.length) % track.length;
    if (ahead <= 42 && (id + Math.floor(item.distance)) % 5 !== 0) {
      lane += (item.offset - lane) * (1 - ahead / 55);
    }
  }
  for (const rival of field) {
    const gap = rival.distance - distance;
    if (rival !== car && gap > 0 && gap < 13 && Math.abs(rival.offset - lane) < 2.8) {
      const pass = Math.abs(rival.offset) > 3 ? -Math.sign(rival.offset) : Math.sign(offset - rival.offset) || 1;
      lane = rival.offset + 3.2 * pass;
    }
  }
  const target = clamp(lane, -here.width + 2.4, here.width - 2.4);
  const demand = (target - offset) * 0.105 + curve * 0.76 - car.yaw * 2.15;
  const danger = Math.max(Math.abs(turn), Math.abs(curve));
  const goal = (47.5 - id * 0.83 + Math.sin(id * 42) * 1.1) * paceFactor(level, field[0].distance - distance);
  const pace = (goal - Math.max(0, danger - 0.3) * (12 - level * 2)) / KARTS[car.model].top;
  const steer = clamp(demand, -1, 1);
  const drift = car.height ? !car.trick && car.airTime > 0.17 && id % 4 !== 1 :
    Math.abs(curve) > 0.35 && speed > 22 && Math.abs(offset) < 6 &&
    (car.drift ? Math.sign(curve) === car.drift && car.driftTime < 1.35 : Math.sign(demand) === Math.sign(curve));
  const input: Controls = {
    steer, drift, gas: true, brake: false,
    boost: car.nitro >= 1 && !car.boostTime && !car.miniTime && danger < 0.36,
  };
  return { input, pace };
}

export function draft(car: Driver, field: Driver[]) {
  const slip = car.speed > 19 && field.some(other => {
    const gap = other.distance - car.distance;
    return gap > 3 && gap < 19 && Math.abs(car.offset - other.offset) < 1.75 && !other.finish;
  });
  car.slipstream = clamp(car.slipstream + DT * (slip ? 1.4 : -0.85), 0, 1);
  if (slip) car.nitro += DT * 0.115;
}

export function resolveContacts(field: Driver[], events: Cue[]) {
  for (let i = 0; i < field.length; i++) {
    const a = field[i];
    if (a.finish || a.invulnerable) continue;
    for (let j = i + 1; j < field.length; j++) {
      const b = field[j];
      const gap = a.distance - b.distance;
      const side = a.offset - b.offset;
      if (b.finish || b.invulnerable || Math.abs(gap) >= 3.05 || Math.abs(side) >= 2.14 || Math.abs(a.height - b.height) > 1.3) continue;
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
      if (i === 0) events.push("bump");
    }
  }
}
