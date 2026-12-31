import { DoubleSide, MeshBasicMaterial } from "three";
import { canvasMap, randomSource } from "./geometry";
import { quad, type Scenery } from "./scenery";
import { instances } from "./worlds/instances";

// A few low plumes travel along the shoulder, underneath the airborne dust.
export function sandDrift(world: Scenery) {
  if (matchMedia("(prefers-reduced-motion: reduce)").matches) return;
  const random = randomSource(701);
  const map = canvasMap(512, 96, c => {
    for (let i = 0; i < 80; i++) {
      const t = random();
      const h = 4 + random() * 12;
      c.save();
      c.translate(125 + t * 255, 73 - 8 * t - t * t * random() * 37);
      c.scale(6 + random() * 2, 1);
      const cloud = c.createRadialGradient(0,0,0,0,0,h);
      cloud.addColorStop(0, "#ffe5b126");
      cloud.addColorStop(1, "#fabc7c00");
      c.fillStyle = cloud;
      c.fillRect(-h,-h,h*2,h*2);
      c.restore();
    }
  });
  const material = new MeshBasicMaterial({ map, transparent: true, opacity: .57, side: DoubleSide,
    depthWrite: false, forceSinglePass: true });
  return instances(world, parts => {
    parts.add(quad, "white", [0,1.7,0], [14,3.7,1], [0,-1.38,.06], material);
    parts.add(quad, "white", [0,1.25,1.4], [12,2.8,1], [0,-1.8,.18], material);
  }, 155, (pose, t, seed) => {
    const a = t * 1.35 + seed * 2.1;
    pose.position.z = Math.sin(a) * 2.3;
    pose.scale.y = .68 + .46 * Math.cos(a - .34);
  });
}
