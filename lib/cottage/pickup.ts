/**
 * 老式越野皮卡：平直铝板车身、外露铰链与镀锌保险杠，长约 4.4 米。
 * 车头朝 +Z，原点在车底地面中心，占地与 COTTAGE_PARKING_WEAR 一致。
 */
import * as THREE from "three";
import { RoundedBoxGeometry } from "three/addons/geometries/RoundedBoxGeometry.js";
import { mergeGeometryParts } from "@/lib/mergeGeometryParts";

export type PickupPart = "paint" | "roof" | "zinc" | "rubber" | "rim" | "glass" | "lamp" | "amber" | "red" | "dark" | "wood" | "seat" | "plate";

const HALF = 0.83;
const FRONT = 1.44;
const REAR = -1.33;
const WHEEL = 0.395;
const WAIST = 1.12;

function box(w: number, h: number, d: number, x: number, y: number, z: number, r = 0.014) {
  return new RoundedBoxGeometry(w, h, d, 3, Math.min(r, w / 2.01, h / 2.01, d / 2.01)).translate(x, y, z);
}

/** 沿 X 挤出的侧板，外形在 (z, y) 平面描述。 */
function sidePanel(points: (shape: THREE.Shape) => void, x: number, thickness: number) {
  const shape = new THREE.Shape();
  points(shape);
  const geometry = new THREE.ExtrudeGeometry(shape, { depth: thickness, bevelEnabled: true, bevelSize: 0.009, bevelThickness: 0.009, bevelSegments: 2, curveSegments: 20 });
  // (z, y, 厚度) → (x, y, z)
  geometry.applyMatrix4(new THREE.Matrix4().makeBasis(new THREE.Vector3(0, 0, 1), new THREE.Vector3(0, 1, 0), new THREE.Vector3(-1, 0, 0)));
  return geometry.translate(x + thickness / 2, 0, 0);
}

function wheel(x: number, z: number, parts: Record<PickupPart, THREE.BufferGeometry[]>) {
  const side = Math.sign(x);
  const tyre = [
    [0.225, -0.085], [0.3, -0.105], [0.355, -0.1], [0.385, -0.082], [0.392, -0.05], [0.392, 0.05], [0.385, 0.082], [0.355, 0.1], [0.3, 0.105], [0.225, 0.085],
  ].map(([r, y]) => new THREE.Vector2(r, y));
  const place = (geometry: THREE.BufferGeometry) => geometry.rotateZ(-side * Math.PI / 2).translate(x, WHEEL, z);
  parts.rubber.push(place(new THREE.LatheGeometry(tyre, 48)));
  // 块状越野花纹。
  for (let i = 0; i < 34; i += 1) {
    for (const s of [-1, 1]) {
      const block = new THREE.BoxGeometry(0.018, 0.075, 0.046);
      block.translate(0.394, s * 0.052, 0).rotateY(((i + (s > 0 ? 0.5 : 0)) / 34) * Math.PI * 2);
      parts.rubber.push(place(block));
    }
  }
  const rim = [[0.0, 0.03], [0.07, 0.03], [0.085, 0.012], [0.15, 0.0], [0.19, 0.028], [0.205, 0.07], [0.232, 0.084], [0.232, 0.098], [0.215, 0.1], [0.198, 0.08], [0.16, -0.02]]
    .map(([r, y]) => new THREE.Vector2(r, y));
  parts.rim.push(place(new THREE.LatheGeometry(rim, 40)));
  parts.zinc.push(place(new THREE.CylinderGeometry(0.052, 0.058, 0.07, 20).translate(0, 0.055, 0)));
  for (let i = 0; i < 5; i += 1) {
    const a = (i / 5) * Math.PI * 2;
    parts.zinc.push(place(new THREE.CylinderGeometry(0.012, 0.012, 0.03, 6).translate(Math.cos(a) * 0.1, 0.025, Math.sin(a) * 0.1)));
  }
}

function arch(shape: THREE.Shape, z: number, radius: number, base: number) {
  const angle = Math.asin((base - WHEEL) / radius);
  shape.lineTo(z + Math.cos(angle) * radius, base);
  shape.absarc(z, WHEEL, radius, angle, Math.PI - angle, false);
}

export function buildPickup(): Partial<Record<PickupPart, THREE.BufferGeometry>> {
  const parts: Record<PickupPart, THREE.BufferGeometry[]> = {
    paint: [], roof: [], zinc: [], rubber: [], rim: [], glass: [], lamp: [], amber: [], red: [], dark: [], wood: [], seat: [], plate: [],
  };
  for (const x of [-0.69, 0.69]) {
    wheel(x, FRONT, parts);
    wheel(x, REAR, parts);
  }
  for (const s of [-1, 1]) {
    const x = s * (HALF - 0.02);
    // 前翼子板、门、货斗侧板三块，板缝露出暗色。
    parts.paint.push(
      sidePanel((p) => {
        p.moveTo(0.84, 0.58);
        p.lineTo(0.84, WAIST - 0.02);
        p.lineTo(2.04, WAIST - 0.06);
        p.lineTo(2.04, 0.6);
        arch(p, FRONT, 0.47, 0.6);
        p.closePath();
      }, x, 0.03),
      sidePanel((p) => {
        p.moveTo(-0.06, 0.56);
        p.lineTo(-0.06, WAIST);
        p.lineTo(0.825, WAIST);
        p.lineTo(0.825, 0.56);
        p.closePath();
      }, x + s * 0.004, 0.03),
      sidePanel((p) => {
        p.moveTo(-2.2, 0.62);
        p.lineTo(-2.2, WAIST + 0.02);
        p.lineTo(-0.075, WAIST + 0.02);
        p.lineTo(-0.075, 0.56);
        p.lineTo(-0.84, 0.56);
        arch(p, REAR, 0.47, 0.62);
        p.closePath();
      }, x, 0.03),
    );
    // 腰线镀锌包边、门铰链、门把手。
    parts.zinc.push(box(0.045, 0.028, 2.13, x, WAIST + 0.035, -1.14, 0.006), box(0.05, 0.022, 0.9, x, WAIST + 0.012, 0.38, 0.006));
    for (const y of [0.7, 0.98]) parts.zinc.push(box(0.02, 0.045, 0.13, s * (HALF + 0.008), y, 0.82, 0.006));
    parts.dark.push(box(0.03, 0.03, 0.12, s * (HALF + 0.022), 1.0, 0.03, 0.01));
    parts.dark.push(box(0.05, 0.1, 1.0, s * (HALF - 0.1), 0.5, 0.38));
    // 门窗上框与立柱。
    const cab = s * (HALF - 0.055);
    parts.paint.push(
      box(0.045, 0.62, 0.05, cab, WAIST + 0.31, -0.04), box(0.045, 0.05, 0.86, cab, WAIST + 0.6, 0.37),
      box(0.04, 0.6, 0.035, cab, WAIST + 0.3, 0.38),
    );
    const pillar = box(0.05, 0.66, 0.055, 0, 0, 0);
    pillar.rotateX(-0.16).translate(cab, WAIST + 0.3, 0.81);
    parts.paint.push(pillar);
    parts.glass.push(box(0.012, 0.52, 0.76, cab, WAIST + 0.31, 0.37, 0.003));
    // 后视镜装在翼子板上。
    parts.dark.push(
      new THREE.CylinderGeometry(0.008, 0.008, 0.26, 8).rotateZ(s * -0.5).translate(s * (HALF + 0.03), WAIST + 0.12, 0.98),
      box(0.13, 0.17, 0.03, s * (HALF + 0.1), WAIST + 0.29, 0.98, 0.02),
    );
    // 前大灯嵌在翼子板前面，示廓灯与转向灯在其外上方。
    const lx = s * 0.63;
    parts.paint.push(box(0.38, 0.5, 0.05, s * 0.635, 0.83, 2.035, 0.02));
    parts.zinc.push(new THREE.TorusGeometry(0.098, 0.014, 10, 32).translate(lx, 0.86, 2.066));
    const lens = new THREE.SphereGeometry(0.15, 28, 10, 0, Math.PI * 2, 0, 0.7).rotateX(Math.PI / 2).translate(lx, 0.86, 1.955);
    parts.lamp.push(lens);
    parts.amber.push(new THREE.CylinderGeometry(0.03, 0.034, 0.03, 16).rotateX(Math.PI / 2).translate(s * 0.77, 0.99, 2.07));
    parts.red.push(new THREE.CylinderGeometry(0.036, 0.04, 0.03, 16).rotateX(Math.PI / 2).translate(s * 0.74, 0.86, -2.225));
    parts.amber.push(new THREE.CylinderGeometry(0.036, 0.04, 0.03, 16).rotateX(Math.PI / 2).translate(s * 0.74, 0.98, -2.225));
    // 车架纵梁与板簧。
    parts.dark.push(box(0.08, 0.14, 4.1, s * 0.36, 0.5, 0), box(0.06, 0.05, 1.1, s * 0.45, 0.36, REAR), box(0.06, 0.05, 1.0, s * 0.45, 0.36, FRONT));
    parts.dark.push(box(0.3, 0.02, 0.9, s * 0.66, 0.92, REAR), box(0.3, 0.02, 0.98, s * 0.66, 0.92, FRONT));
    parts.dark.push(box(0.22, 0.24, 0.012, s * 0.7, 0.36, REAR - 0.5));
    parts.seat.push(box(0.5, 0.12, 0.46, s * 0.4, 0.98, 0.22, 0.04), box(0.5, 0.5, 0.1, s * 0.4, 1.25, -0.02, 0.04));
  }
  // 机盖与备胎座：中缝有折线，两侧露出散热缝。
  const bonnet = box(1.2, 0.045, 1.12, 0, WAIST + 0.035, 1.45, 0.02);
  bonnet.translate(0, 0, 0);
  parts.paint.push(bonnet, box(1.66, 0.03, 1.2, 0, WAIST - 0.045, 1.44, 0.012), box(0.36, 0.02, 1.0, 0, WAIST + 0.062, 1.45, 0.009));
  // 凹进的格栅。
  parts.dark.push(box(0.86, 0.46, 0.03, 0, 0.83, 1.93));
  parts.paint.push(box(0.92, 0.06, 0.05, 0, 1.06, 2.03), box(0.92, 0.07, 0.05, 0, 0.6, 2.03));
  for (let i = 0; i < 9; i += 1) parts.zinc.push(box(0.82, 0.008, 0.012, 0, 0.67 + i * 0.042, 1.99, 0.002));
  for (let i = 0; i < 13; i += 1) parts.zinc.push(box(0.008, 0.36, 0.012, -0.4 + i * 0.0667, 0.83, 1.982, 0.002));
  // 保险杠、车架头、拖钩、牌照。
  parts.zinc.push(box(1.6, 0.13, 0.07, 0, 0.5, 2.17, 0.012), box(1.5, 0.1, 0.05, 0, 0.5, -2.24, 0.012));
  parts.plate.push(box(0.5, 0.11, 0.012, 0, 0.5, 2.212, 0.004), box(0.5, 0.11, 0.012, 0, 0.62, -2.24, 0.004));
  // 前围、挡风玻璃、雨刮、车顶。
  parts.paint.push(box(1.6, 0.1, 0.12, 0, WAIST + 0.03, 0.88), box(1.6, 0.06, 0.05, 0, WAIST + 0.6, 0.765));
  const screen = box(1.5, 0.52, 0.012, 0, 0, 0, 0.003);
  screen.rotateX(-0.16).translate(0, WAIST + 0.33, 0.815);
  parts.glass.push(screen);
  const divider = box(0.045, 0.56, 0.04, 0, 0, 0);
  divider.rotateX(-0.16).translate(0, WAIST + 0.33, 0.82);
  parts.paint.push(divider);
  for (const s of [-1, 1]) {
    const wiper = box(0.34, 0.012, 0.012, 0, 0, 0, 0.004);
    wiper.rotateZ(0.12).rotateX(-0.16).translate(s * 0.4, WAIST + 0.12, 0.862);
    parts.dark.push(wiper);
  }
  parts.roof.push(box(1.64, 0.075, 1.02, 0, WAIST + 0.665, 0.36, 0.034), box(1.5, 0.03, 0.9, 0, WAIST + 0.71, 0.36, 0.014));
  parts.paint.push(box(1.6, 0.3, 0.035, 0, WAIST - 0.12, -0.085), box(1.6, 0.13, 0.035, 0, WAIST + 0.56, -0.075), box(0.26, 0.62, 0.035, -0.67, WAIST + 0.3, -0.075), box(0.26, 0.62, 0.035, 0.67, WAIST + 0.3, -0.075));
  parts.glass.push(box(1.1, 0.36, 0.01, 0, WAIST + 0.32, -0.075, 0.003));
  // 驾驶舱内饰。
  parts.dark.push(box(1.56, 0.03, 1.7, 0, 0.6, 0.45), box(1.5, 0.2, 0.2, 0, WAIST - 0.02, 0.72));
  const steer = new THREE.TorusGeometry(0.2, 0.013, 8, 32).rotateX(-0.75).translate(0.38, WAIST + 0.14, 0.56);
  parts.dark.push(steer);
  // 货斗：木底板、尾门、备胎靠在前壁。
  for (let i = 0; i < 9; i += 1) parts.wood.push(box(0.165, 0.025, 2.04, -0.7 + i * 0.175, 0.74, -1.14, 0.006));
  parts.dark.push(box(1.56, 0.03, 2.06, 0, 0.71, -1.14));
  parts.paint.push(box(1.62, 0.46, 0.035, 0, 0.91, -2.19));
  parts.zinc.push(box(1.64, 0.028, 0.05, 0, WAIST + 0.035, -2.19, 0.006));
  for (const x of [-0.5, 0, 0.5]) parts.paint.push(box(0.05, 0.4, 0.02, x, 0.91, -2.215, 0.006));
  const spare = new THREE.TorusGeometry(0.29, 0.1, 14, 40).scale(1, 1, 0.95).rotateX(0.18).translate(-0.32, 1.12, -0.28);
  parts.rubber.push(spare);

  const result: Partial<Record<PickupPart, THREE.BufferGeometry>> = {};
  for (const [key, list] of Object.entries(parts) as [PickupPart, THREE.BufferGeometry[]][]) {
    const merged = mergeGeometryParts(list);
    if (merged) result[key] = merged;
  }
  return result;
}
