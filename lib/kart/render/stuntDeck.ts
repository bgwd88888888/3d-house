import { BufferGeometry, DoubleSide, Float32BufferAttribute, MeshBasicMaterial, type Material } from "three";
import { APPROACH, rampSurface, type Ramp } from "../stunts";
import { roadPosition, type Track } from "../track";
import { canvasMap } from "./geometry";
import { align } from "./road";
import { sides, type Scenery } from "./scenery";

function runway(roll: boolean) {
  const map = canvasMap(768, 1024, ctx => {
    const glow = roll ? "#ff63c6" : "#ffaf36";
    const paint = ctx.createLinearGradient(0, 1024, 0, 0);
    paint.addColorStop(0, "#171e3c");
    paint.addColorStop(0.54, roll ? "#952181" : "#c14214");
    paint.addColorStop(1, glow);
    ctx.fillStyle = paint;
    ctx.fillRect(0, 0, 768, 1024);
    for (let i = 0; i < 128; i++) {
      ctx.fillStyle = i % 8 ? "#05061940" : "#04102388";
      ctx.fillRect(0, i * 8, 768, i % 8 ? 2 : 5);
    }
    for (const x of [0, 688]) {
      ctx.fillStyle = "#121b2f";
      ctx.fillRect(x, 0, 80, 1024);
      for (let y = 5; y < 1024; y += 64) {
        ctx.fillStyle = glow;
        ctx.fillRect(x + 12, y, 56, 54);
        ctx.fillStyle = "#ffffdf";
        ctx.fillRect(x + 18, y, 44, 8);
      }
    }
    ctx.lineJoin = "round";
    ctx.shadowColor = glow;
    ctx.shadowBlur = 18;
    for (let y = 86; y < 900; y += 234) {
      ctx.beginPath();
      ctx.moveTo(114, y + 145);
      ctx.lineTo(384, y);
      ctx.lineTo(654, y + 145);
      ctx.strokeStyle = "#15142c";
      ctx.lineWidth = 99;
      ctx.stroke();
      ctx.strokeStyle = "#fffbea";
      ctx.lineWidth = 64;
      ctx.stroke();
    }
  });
  map.anisotropy = 8;
  return new MeshBasicMaterial({ map, vertexColors: true, side: DoubleSide });
}

function incline(track: Track, ramp: Ramp) {
  const positions: number[] = [], uv: number[] = [], indices: number[] = [];
  const cols = 9;
  for (let i = 0; i <= APPROACH; i++) {
    const distance = ramp.at - APPROACH + i;
    const p = track.at(distance);
    for (let j = 0; j <= cols; j++) {
      const u = j / cols;
      const side = ramp.side ? ramp.side * (0.08 + u * 0.92) : 2 * u - 1;
      const x = side * p.width;
      const { height } = rampSurface(ramp, distance, x);
      positions.push(...roadPosition(p, x, height + 0.058).toArray());
      uv.push(u, i / APPROACH);
      const k = i * (cols + 1) + j;
      if (i && j) indices.push(k - cols - 2, k - cols - 1, k, k - cols - 2, k, k - 1);
    }
  }
  const geometry = new BufferGeometry();
  geometry.setAttribute("position", new Float32BufferAttribute(positions, 3));
  geometry.setAttribute("uv", new Float32BufferAttribute(uv, 2));
  geometry.setIndex(indices);
  geometry.computeVertexNormals();
  return geometry;
}

function lip({ parts, track, neon }: Scenery, ramp: Ramp, surface: Material) {
  const color = ramp.side ? "#ff55c0" : "#ffae33";
  parts.root.identity();
  parts.add(incline(track, ramp), "white", undefined, undefined, undefined, surface);
  for (const side of (ramp.side ? [ramp.side] : sides)) {
    for (let k = 0; k < APPROACH; k += 2) {
      const at = ramp.at - k - 1;
      const p = track.at(at);
      const offset = side * p.width;
      const { height } = rampSurface(ramp, at, offset);
      const over = ramp.at - k;
      const high = rampSurface(ramp, over, offset).height;
      parts.root.copy(align(p, offset));
      parts.box("#2a2034", [0, high * 0.45, 0], [0.31, high + 0.26, 2.11]);
      parts.box(color, [0, height + 0.18, 0], [0.348, 0.133, 1.72], [high - height, 0, 0], neon);
    }
    for (let k = 0; k < 3; k++) {
      const at = ramp.at - APPROACH - 8 - k * 6;
      const p = track.at(at);
      parts.root.copy(align(p, side * p.width * 0.57, 0.06));
      for (const s of sides) {
        parts.box(color, [s * 0.995, 0, 0], [2.71, 0.044, 0.56], [0, -s * 0.714, 0], neon);
      }
    }
  }
  const p = track.at(ramp.at);
  parts.root.copy(align(p));
  if (ramp.side) {
    const w = p.width * 0.92;
    parts.box("#34203f", [ramp.side * p.width * 0.54, 0.027, 0.013], [w, 0.09, 0.05]);
    for (let i = 0; i < 18; i++) {
      const x = ramp.side * (p.width * 0.08 + w * (i + 0.5) / 18);
      const h = rampSurface(ramp, ramp.at, x).height;
      parts.box("#34203f", [x, h / 2 - 0.04, 0.038], [w / 18 + 0.004, h + 0.08, 0.106]);
    }
  } else parts.box("#2f2f3a", [0, 0.87, 0.01], [p.width * 2, 2.72, 0.2]);
}

function landing({ track, parts, neon }: Scenery, ramp: Ramp) {
  const end = ramp.at + ramp.gap;
  const p = track.at(end);
  parts.root.copy(align(p));
  parts.box("#15192d", [0, -1.83, -0.1], [p.width * 2 + 1.1, 3.68, 1.22]);
  for (let i = -7; i <= 7; i++) {
    const s = Math.sign(i);
    const x = p.width * i * 0.126;
    parts.box("#ffab15", [x, -1.75, 0.542], [0.45, 2.36, 0.11], [0, 0, -s * 0.302], neon);
  }
  for (let i = 0; i < 7; i++) {
    const d = end + i * 3.7 + 0.3;
    const deck = track.at(d);
    parts.root.copy(align(deck));
    for (const s of sides) {
      const x = s * (deck.width - 0.74);
      parts.box("#2bfedf", [x, 0.049, 0], [1.32, 0.04, 0.478], undefined, neon);
      if (i % 3) continue;
      parts.box("#102343", [x + s * 1.28, 2.09, 0], [0.57, 6.29, 0.97]);
      parts.box("#44ffdc", [x + s * 1.28, 3.16, 0.496], [0.31, 3.73, 0.22], undefined, neon);
    }
  }
}

export function stuntDeck(world: Scenery) {
  const roll = runway(true);
  const jump = world.track.gaps.length ? runway(false) : roll;
  for (const pad of world.track.stunts) {
    lip(world, pad, pad.side ? roll : jump);
    if (pad.gap) landing(world, pad);
  }
  world.parts.finish(world.root, false);
  world.parts.root.identity();
}
