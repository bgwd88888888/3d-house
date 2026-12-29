import { BufferGeometry, DoubleSide, Float32BufferAttribute, MeshPhysicalMaterial } from "three";
import type { XYZ } from "../geometry";
import { black, sides, stroke, type Kit } from "./construction";

// The screen wraps around the driver's shoulders. Its bottom edge follows the
// scuttle, while the top edge rolls back towards the air intakes.
function surface(u: number, v: number, rake: number): XYZ {
  const a = u * 1.91;
  const edge = Math.abs(u);
  return [
    Math.sin(a) * (0.641 - 0.139 * v + 0.028 * Math.sin(v * Math.PI)),
    0.768 + 0.061 * Math.cos(a) + v * (0.373 - 0.193 * edge * edge + rake) + 0.028 * Math.sin(v * Math.PI),
    0.048 - (1.163 - 0.741 * v) * Math.cos(a) + v * 0.038,
  ];
}

function windscreen(n: number, rows: number, rake: number) {
  const p: number[] = [], indices: number[] = [];
  for (let j = 0; j <= rows; j++) for (let i = 0; i <= n; i++) {
    const a = p.length / 3;
    p.push(...surface(i * 2 / n - 1, j / rows, rake));
    if (i && j) indices.push(a, a - 1, a - n - 1, a - 1, a - n - 2, a - n - 1);
  }
  const geometry = new BufferGeometry();
  geometry.setAttribute("position", new Float32BufferAttribute(p, 3));
  geometry.setIndex(indices);
  geometry.computeVertexNormals();
  return geometry;
}

function laminate() {
  const glass = new MeshPhysicalMaterial({
    vertexColors: true, roughness: 0.092, metalness: 0.37, clearcoat: 1, clearcoatRoughness: 0.09,
    envMapIntensity: 1.91, transparent: true, depthWrite: false, side: DoubleSide, opacity: 0.34,
  });
  glass.forceSinglePass = true;
  glass.onBeforeCompile = shader => {
    shader.fragmentShader = shader.fragmentShader.replace("#include <opaque_fragment>", `
      float rim = 1.0 - saturate(abs(dot(normal, geometryViewDir)));
      diffuseColor.a += rim * rim * 0.61;
      #include <opaque_fragment>
    `);
  };
  return glass;
}

export function speedsterScreen({ body, m, spec, trim }: Kit) {
  const rake = spec.id === "regent" || spec.id === "thunder" ? 0.047 : spec.id === "eclipse" ? -0.049 : 0;
  const low = body.lowDetail;
  body.add(windscreen(low ? 10 : 36, low ? 2 : 9, rake), low ? "#203d53" : "#275580",
    undefined, undefined, undefined, low ? m.glass : laminate());
  for (const s of sides) {
    const outline = (v: number) => Array.from({ length: low ? 4 : 10 }, (_, i) => surface(i / (low ? 3 : 9), v, rake));
    stroke(body, m.rubber, black, s, 0.029, outline(0.06));
    stroke(body, m.metal, spec.alloy, s, 0.012, outline(1));
    if (low) continue;
    stroke(body, m.metal, trim, s, 0.012, outline(0.085));
    stroke(body, m.rubber, black, s, 0.018, [surface(0.966, 0.16, rake), surface(0.966, 0.68, rake), surface(0.966, 1, rake)]);
  }
}
