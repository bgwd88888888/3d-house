import { chassis } from "../chassis";
import { livery } from "../livery";
import type { Kit } from "./construction";
import { aeroKit } from "./aeroKit";
import { aura } from "./aura";
import { badge } from "./badge";
import { streamliner } from "./streamliner";
import { front } from "./front";
import { platform } from "./platform";
import { raceWheels } from "./rims";
import { turbines } from "./turbines";
import { aeroRig } from "./wings";

export function buildSpecial(kit: Kit, number: number) {
  const { spec, paint, trim, body, m } = kit;
  const aero = aeroRig(kit);
  const sport = "chassis" in spec;
  if (sport) {
    chassis(body, m, paint, trim, spec.chassis, aero.wing.position.y);
    if (!body.lowDetail) {
      badge(kit);
      livery(body, number);
    }
  } else {
    platform(kit);
    front({ ...kit, spec });
  }
  streamliner(kit);
  turbines(kit);
  if (!body.lowDetail) aeroKit(kit);
  const [x,y,z] = sport ? [0.69,0.452,-1.88] : [0.862,0.504,-2.046];
  const lamps = !body.lowDetail && aura([[-x,y,z,0.276],[x,y,z,0.276],
    [-1.284,0.219,0.17,0.335],[1.284,0.219,0.17,0.335]],spec.core);
  return { ...aero, axle: raceWheels(kit), spec, lamps };
}
