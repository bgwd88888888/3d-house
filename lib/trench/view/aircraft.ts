import * as T from "three";
import {lerp, type Sortie} from "../battle/rules";
import {dropZone, flightPath, impactAt, payload, fallTime} from "../battle/sortie";
import { mergeGeometryParts } from "../../mergeGeometryParts";

function bomber() {
  const aircraft = new T.Group();
  const metal: T.BufferGeometry[] = [], dark: T.BufferGeometry[] = [];
  const body = (parts: T.BufferGeometry[], x: number, y: number, z: number, a: number, b: number, c: number) =>
    parts.push(new T.SphereGeometry(1, 16, 10).scale(a, b, c).translate(x, y, z));
  body(metal, 0, 0, 0, 7.6, .79, .76);
  body(dark, 3.5, .61, 0, 1.89, .49, .61);
  body(dark, 6.4, 0, 0, 1.32, .54, .51);
  body(metal, -6.3, .77, 0, 1.14, 1.6, .16);
  body(metal, -6.1, .21, 0, 1.44, .18, 3.56);
  body(metal, .55, .03, 0, 2.23, .36, 10.55);
  for (const z of [-3.38, 3.38]) {
    body(metal, 1.02, -.04, z, 2.59, .69, .64);
    body(dark, 3.06, .01, z, .65, .66, .67);
    body(metal, 3.62, 0, z, .56, .26, .26);
    const blur = new T.Mesh(new T.CircleGeometry(1.92, 28), new T.MeshBasicMaterial({
      color: 0x151713, transparent: true, opacity: .22, depthWrite: false, side: T.DoubleSide,
    }));
    blur.rotation.y = Math.PI / 2;
    blur.position.set(3.81, 0, z);
    aircraft.add(blur);
  }
  function batch(parts: T.BufferGeometry[], color: number) {
    const mesh = new T.Mesh(mergeGeometryParts(parts)!, new T.MeshStandardMaterial({color, roughness: .61}));
    mesh.castShadow = true;
    aircraft.add(mesh);
  }
  batch(metal, 0x424338);
  batch(dark, 0x131c22);
  return aircraft;
}

export function createAircraft(scene: T.Scene) {
  const plane = bomber();
  const distant = plane.clone();
  distant.scale.setScalar(.59);
  const silhouette = new T.MeshBasicMaterial({color: 0x423e36, fog: false, transparent: true, opacity: .86});
  distant.traverse(mesh => { if (mesh instanceof T.Mesh) mesh.material = silhouette; });
  const bomb = new T.Mesh(new T.SphereGeometry(.16, 9, 6), new T.MeshStandardMaterial({color: 0x242324}));
  bomb.scale.y = 3.7;
  const bombs = Array.from({length: payload}, () => bomb.clone());
  scene.add(plane, distant, ...bombs);
  return (sortie: Sortie | null, time: number) => {
    const phase = time % 43;
    distant.visible = phase < 15;
    distant.position.set(95 - phase * 15, 29 + Math.sin(phase * .27), -104 + phase);
    distant.rotation.set(-.24, Math.PI, -.055);
    plane.visible = !!sortie;
    for (const b of bombs) b.visible = false;
    if (!sortie) return;
    const {target, elapsed} = sortie;
    const t = elapsed - 2.03;
    const {x, y, z} = flightPath(target, elapsed);
    plane.position.set(x, y, z);
    plane.rotation.set(.22 + t * .24, -.06, t * .12);
    for (let i = sortie.dropped; i < payload; i++) {
      const release = impactAt(i) - fallTime;
      if (elapsed < release) break;
      const a = flightPath(target, release);
      const b = dropZone(target, i);
      const p = (elapsed - release) / fallTime;
      const shell = bombs[i];
      shell.visible = true;
      shell.position.set(lerp(a.x, b.x, p), lerp(a.y, b.y, p * p), lerp(a.z, b.z, p));
      shell.rotation.set(-.25, .05, (1 - p) * 1.2);
    }
  };
}
