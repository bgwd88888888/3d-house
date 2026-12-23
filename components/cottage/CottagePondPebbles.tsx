"use client";

/** 池岸碎石滩：几百颗大小不一的卵石盖住平整的石岸，靠水的一圈颜色更深更润。 */
import { useEffect, useMemo } from "react";
import * as THREE from "three";
import { mergeVertices } from "three/addons/utils/BufferGeometryUtils.js";
import { seeded } from "@/lib/cottage/random";
import { getPondBankPoint, getPondWaterHeight } from "@/lib/gardenPondLayout";

const COUNT = 620;
const TONES = ["#8f8a7e", "#a59c8a", "#77736a", "#b3a78f", "#6a655c", "#978873"];

function pebbleGeometry(): THREE.BufferGeometry {
  const ball = new THREE.IcosahedronGeometry(1, 2);
  ball.deleteAttribute("uv");
  ball.deleteAttribute("normal");
  const geometry = mergeVertices(ball);
  const position = geometry.getAttribute("position");
  const p = new THREE.Vector3();
  for (let i = 0; i < position.count; i += 1) {
    p.fromBufferAttribute(position, i);
    p.multiplyScalar(1 + 0.12 * Math.sin(p.x * 2.6 + 1) * Math.cos(p.z * 2.2) + 0.07 * Math.sin(p.y * 4.1 + p.x * 3));
    position.setXYZ(i, p.x, p.y, p.z);
  }
  geometry.computeVertexNormals();
  return geometry;
}

export function CottagePondPebbles() {
  const mesh = useMemo(() => {
    const rand = seeded(88);
    const material = new THREE.MeshStandardMaterial({ roughness: 0.72, envMapIntensity: 0.9 });
    const pebbles = new THREE.InstancedMesh(pebbleGeometry(), material, COUNT);
    const object = new THREE.Object3D();
    const color = new THREE.Color();
    for (let i = 0; i < COUNT; i += 1) {
      // 靠水线最密，向泥岸渐稀；少量滚进浅水里。
      const t = -0.1 + 0.95 * Math.pow(rand(), 1.45);
      const [x, z] = getPondBankPoint(rand() * Math.PI * 2, t);
      const size = 0.018 + 0.06 * Math.pow(rand(), 2.6);
      object.position.set(x, getPondWaterHeight(x) + (t < 0 ? -0.02 : 0.018 - 0.05 * Math.max(0, t - 0.35)) + size * 0.15, z);
      object.rotation.set((rand() - 0.5) * 0.7, rand() * 6.28, (rand() - 0.5) * 0.7);
      object.scale.set(size * (0.9 + rand() * 0.6), size * (0.45 + rand() * 0.35), size * (0.8 + rand() * 0.4));
      object.updateMatrix();
      pebbles.setMatrixAt(i, object.matrix);
      const wet = 1 - THREE.MathUtils.smoothstep(t, 0.02, 0.22);
      color.set(TONES[Math.floor(rand() * TONES.length)]).multiplyScalar((0.72 + rand() * 0.45) * (1 - wet * 0.5));
      pebbles.setColorAt(i, color);
    }
    pebbles.castShadow = true;
    pebbles.receiveShadow = true;
    pebbles.computeBoundingSphere();
    return pebbles;
  }, []);

  useEffect(() => () => {
    mesh.geometry.dispose();
    (mesh.material as THREE.Material).dispose();
    mesh.dispose();
  }, [mesh]);

  return <primitive object={mesh} />;
}
