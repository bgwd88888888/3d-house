import { DoubleSide, MeshLambertMaterial, type BufferGeometry } from "three";
import { canvasMap, randomSource } from "../geometry";

// Four horizontal bands keep the trees and cliffs in the same draw batch.
export function woodland(shape: BufferGeometry, band: number) {
  const uv = shape.attributes.uv;
  for (let i = 0; i < uv.count; i++) uv.setY(i, (band + 0.04 + uv.getY(i) * 0.92) / 4);
  return shape;
}

const edge = [[0,-1],[.13,-.63],[.21,-.69],[.22,-.34],[.66,-.77],[.61,-.51],
  [.78,-.53],[.43,-.05],[1,-.28],[.83,-.07],[.96,.03],[.46,.18],[.71,.43],[.14,.31],[0,.45]];
const outline = [...edge, ...edge.slice().reverse().map(([x, y]) => [-x, y])];

function mapleLeaf(ctx: CanvasRenderingContext2D, x: number, y: number, radius: number, angle: number, tone: number) {
  ctx.save();
  ctx.translate(x, y);
  ctx.rotate(angle);
  ctx.scale(radius, radius);
  ctx.fillStyle = `rgb(255,${tone},${tone - 45})`;
  ctx.beginPath();
  for (const [u, v] of outline) ctx.lineTo(u, v);
  ctx.fill();
  ctx.strokeStyle = "#892d2280";
  ctx.lineWidth = .05;
  ctx.beginPath();
  ctx.moveTo(0, .86);
  ctx.lineTo(0, -.82);
  for (const s of [1, -1]) {
    ctx.moveTo(0, .25);
    ctx.lineTo(s * .64, -.61);
    ctx.moveTo(0, .25);
    ctx.lineTo(s * .77, -.1);
  }
  ctx.stroke();
  ctx.restore();
}

// One cutout carries the twig silhouettes at the edge of each crown and
// doubles as a small pile of fallen leaves against the kerb.
export function leafSpray() {
  const random = randomSource(183);
  const map = canvasMap(384, 384, ctx => {
    for (let i = 0; i < 73; i++) {
      const a = i * 2.4, d = Math.sqrt(random()) * 145;
      mapleLeaf(ctx, 192 + Math.cos(a) * d, 192 + Math.sin(a) * d, 17 + random() * 24, a + random(), 162 + random() * 92);
    }
  });
  return new MeshLambertMaterial({ map, vertexColors: true, side: DoubleSide, alphaTest: .48 });
}
