import { CylinderGeometry, OctahedronGeometry, TorusGeometry } from "three";
import { Parts, type XYZ } from "./geometry";
import type { Scenery } from "./scenery";

export const towerSite = { x: -131, z: -295 };

function radial(angle: number, radius: number, y: number): XYZ {
  return [Math.sin(angle) * radius, y, Math.cos(angle) * radius];
}

// The spiral climbs around this beacon. The light bands follow the climb.
export function spiralTower({ lit, neon, root, animations }: Scenery) {
  const core = new Parts(lit);
  const bands = new Parts(neon);
  const cyan = "#48faff", rose = "#ff46b7";
  core.add(new CylinderGeometry(9, 16, 136, 12), "#16133b", [0, 50, 0]);
  for (let i = 0; i < 12; i++) {
    const a = i * Math.PI / 6;
    core.rod("#55379a", radial(a, 19, -14), radial(a, 11, 115), 1.25);
    core.rod(i % 2 ? cyan : rose, radial(a, 20.1, -14), radial(a, 12.1, 116), 0.34, neon, 6);
  }
  const ring = new TorusGeometry(21.7, 0.49, 6, 64);
  for (let i = 0; i < 5; i++) {
    const height = 11 + i * 24;
    core.add(new CylinderGeometry(19, 22, 3.5, 24), "#362667", [0, height, 0]);
    core.add(ring, i % 2 ? rose : cyan, [0, height - 1.1, 0], undefined, [Math.PI / 2, 0, 0], neon);
  }
  for (let i = 0; i < 96; i++) {
    const a = i * Math.PI / 24;
    for (const offset of [0, Math.PI]) {
      bands.rod(offset ? cyan : rose, radial(offset - a, 25, i), radial(offset - a - Math.PI / 24, 25, i + 1), 0.33, neon, 5);
    }
  }
  bands.add(new OctahedronGeometry(9), "#fff5ad", [0, 128, 0], [0.7, 1.6, 0.7]);
  const tower = core.group();
  const rotor = bands.group();
  tower.position.set(towerSite.x, 0, towerSite.z);
  tower.add(rotor);
  root.add(tower);
  animations.push(time => { rotor.rotation.y = time * 0.76; });
}
