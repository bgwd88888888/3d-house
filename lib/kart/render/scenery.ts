import { DoubleSide, Group, MeshBasicMaterial, MeshLambertMaterial, PlaneGeometry } from "three";
import { type CircuitId } from "../circuits";
import { type Track } from "../track";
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
};

export function scenery(track: Track) {
  const root = new Group();
  const lit = new MeshLambertMaterial({ vertexColors: true, side: DoubleSide });
  const neon = new MeshBasicMaterial({ vertexColors: true, side: DoubleSide });
  const parts = new Parts(lit);
  const id = track.circuit.id;
  const random = randomSource(141);
  const palette = colors[id];
  const animations: ((time: number) => void)[] = [];
  const clear = (x: number, z: number, radius: number) => {
    const min = (radius + 13) ** 2;
    for (let i = 0; i < track.samples.length; i += 4) {
      const p = track.samples[i];
      if ((p.x - x) ** 2 + (p.z - z) ** 2 < min) return false;
    }
    if (track.cut) for (let i = 0; i < track.cut.samples.length; i += 4) {
      const p = track.cut.samples[i];
      if ((p.x - x) ** 2 + (p.z - z) ** 2 < min) return false;
    }
    return true;
  };
  return { root, lit, neon, parts, track, id, random, palette, animations, clear };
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
