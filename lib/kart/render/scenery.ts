import { DoubleSide, Frustum, Group, Matrix4, MeshBasicMaterial, MeshLambertMaterial, PlaneGeometry, type PerspectiveCamera } from "three";
import { type CircuitId } from "../circuits";
import { type Track, type TrackPoint } from "../track";
import { canvasMap, Parts, randomSource } from "./geometry";

export const quad = new PlaneGeometry();
export const sides = [-1, 1];
export const colors = {
  bay: ["#096bd5", "#1fe4ff", "#ffd322"],
  mesa: ["#a93821", "#ff9f28", "#ffeb65"],
  metro: ["#5121d4", "#11eaff", "#ff28cb"],
  maple: ["#ab2217", "#ffb93c", "#ff5923"],
  frost: ["#245891", "#92faff", "#ff6423"],
  lantern: ["#5e3aad", "#63fff8", "#ff497b"],
  bayan: ["#15756e", "#ffde72", "#ed5229"], abyss: ["#243885", "#3bffff", "#be63ff"],
  celestial: ["#9f2440", "#ffe69e", "#4eeed7"], caldera: ["#942922", "#ffb829", "#ff4d13"],
  ruins: ["#0a5153", "#b0ffba", "#fdd46a"], orbit: ["#4845ad", "#7beeff", "#bc73ff"],
};

// Static grid shared by the main route and every shortcut. Nearby foliage and
// buildings only need to check road samples in the cells their bounds touch.
function roadClearance(track: Track) {
  const cells = new Map<number, TrackPoint[]>();
  const cell = (v: number) => Math.floor(v / 48);
  for (const path of [track.samples, ...track.cuts.map(cut => cut.samples)]) {
    for (let i = 0; i < path.length; i += 4) {
      const p = path[i], index = cell(p.x) * 4096 + cell(p.z);
      if (!cells.has(index)) cells.set(index, []);
      cells.get(index)!.push(p);
      if (path === track.samples) for (const cut of track.cuts) {
        const apron = cut.opening(i * track.length / path.length) * cut.side;
        if (apron) {
          const edge = { ...p, x: p.x + apron * Math.cos(p.heading), z: p.z + apron * Math.sin(p.heading) };
          const key = cell(edge.x) * 4096 + cell(edge.z);
          if (!cells.has(key)) cells.set(key, []);
          cells.get(key)!.push(edge);
        }
      }
    }
  }
  return (x: number, z: number, radius: number) => {
    const r = radius + 13;
    for (let i = cell(x - r); i <= cell(x + r); i++) for (let j = cell(z - r); j <= cell(z + r); j++) {
      const points = cells.get(i * 4096 + j);
      if (points) for (const p of points) if ((p.x - x) ** 2 + (p.z - z) ** 2 < r * r) return false;
    }
    return true;
  };
}

export function scenery(track: Track) {
  const root = new Group();
  const lit = new MeshLambertMaterial({ vertexColors: true, side: DoubleSide });
  const neon = new MeshBasicMaterial({ vertexColors: true, side: DoubleSide });
  const parts = new Parts(lit);
  const id = track.circuit.id;
  const random = randomSource(141);
  const palette = colors[id];
  const animations: ((time: number) => void)[] = [];
  const clear = roadClearance(track);
  const view = new Frustum(), clip = new Matrix4();
  const batches: ((camera: PerspectiveCamera, time: number) => void)[] = [];
  function animate(camera: PerspectiveCamera, time: number) {
    for (const update of animations) update(time);
    if (!batches.length) return;
    camera.updateMatrixWorld();
    view.setFromProjectionMatrix(clip.multiplyMatrices(camera.projectionMatrix, camera.matrixWorldInverse));
    for (const update of batches) update(camera, time);
  }
  return { root, lit, neon, parts, track, id, random, palette, animations, clear, view, batches, animate };
}
export type Scenery = ReturnType<typeof scenery>;

export function lettering(text: string, id: CircuitId, check = false) {
  const map = canvasMap(1024, 160, c => {
    const [a, b] = colors[id];
    c.fillStyle = "#10182d";
    c.fillRect(0, 0, 1024, 160);
    for (let i = 0; i < 55; i++) {
      const x = i * 36;
      c.fillStyle = i % 3 ? "#1c2640" : "#202a40";
      c.beginPath();
      c.moveTo(x, 0); c.lineTo(x + 23, 0); c.lineTo(x - 51, 160); c.lineTo(x - 74, 160); c.fill();
    }
    for (let i = 0; i < 2; i++) {
      c.fillStyle = i ? b : a;
      c.fillRect(0, i * 149, 1024, 11);
      c.save();
      c.translate(i ? 1024 : 0, 0);
      c.scale(i ? -1 : 1, 1);
      if (check) {
        for (let j = 0; j < 24; j++) {
          if ((j + Math.floor(j / 6)) % 2) {
            c.fillStyle = "#fff";
            c.fillRect((j % 6) * 32, Math.floor(j / 6) * 33 + 14, 32, 33);
          }
        }
      } else {
        for (let j = 0; j < 3; j++) {
          const x = j * 50;
          c.beginPath();
          c.moveTo(x, 16); c.lineTo(x + 31, 16); c.lineTo(x + 71, 80);
          c.lineTo(x + 31, 144); c.lineTo(x, 144); c.lineTo(x + 40, 80); c.fill();
        }
      }
      c.restore();
    }
    c.fillStyle = "#ffffff";
    c.font = "italic 1000 109px Arial";
    c.textAlign = "center";
    c.fillText(text, 506, 119, 595);
    c.strokeStyle = "white"; c.lineWidth = 3; c.strokeText(text, 506, 119, 595);
  });
  return new MeshBasicMaterial({ map, side: DoubleSide, vertexColors: true });
}
