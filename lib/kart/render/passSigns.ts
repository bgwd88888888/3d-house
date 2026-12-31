import { DoubleSide, MeshBasicMaterial } from "three";
import type { Driver } from "../grid";
import { canEnter, gateRequirement, type Shortcut } from "../shortcut";
import { canvasMap, Parts } from "./geometry";
import { align } from "./road";
import { quad, sides, type Scenery } from "./scenery";

const mint = "#54ffbe";
const post = "#35465a";

function directionBoard(cut: Shortcut) {
  const { side, name } = cut;
  const saving = Math.round(cut.end - cut.start - cut.length);
  const map = canvasMap(768, 212, c => {
    c.fillStyle = "#063c38";
    c.fillRect(0, 0, 768, 212);
    c.strokeStyle = mint;
    c.lineWidth = 9;
    c.strokeRect(6, 6, 756, 200);
    c.fillStyle = "white";
    c.textAlign = "center";
    const cx = 384 - side * 94;
    c.font = '900 86px "PingFang SC", "Microsoft YaHei", sans-serif';
    c.fillText(name + "  −" + saving + "m", cx, 106, 532);
    c.fillStyle = mint;
    c.font = 'bold 46px Arial, "PingFang SC", sans-serif';
    c.fillText(gateRequirement(cut) || "S H O R T C U T", cx, 169);
    c.translate(384 + side * 254, 102);
    c.scale(side, 1);
    c.lineWidth = 25;
    c.beginPath();
    c.moveTo(-51, 54); c.lineTo(46, -43); c.lineTo(-48, -43);
    c.moveTo(46, -43); c.lineTo(46, 51);
    c.stroke();
  });
  return new MeshBasicMaterial({ map, vertexColors: true, side: DoubleSide });
}

function markBranch({ parts, track, root, neon, palette }: Scenery, cut: Shortcut) {
  const { start, side, shift, samples } = cut;
  const board = directionBoard(cut);
  const light = new MeshBasicMaterial({ color: mint });
  const accent = cut === track.cut && track.circuit.cut ? mint : palette[1];
  for (const offsets of [[118, 150, 102], [32, 18, 8]]) {
    const at = offsets.find(delta => !track.inTunnel(start - delta) && !track.nearFlight(start - delta));
    if (!at) continue;
    const d = start - at;
    const p = track.at(d);
    const edge = side * (track.clearance(d, p.width, side) + 0.6);
    parts.root.copy(align(p, edge));
    parts.rod(post, [0, -1, 0], [0, 9.2, 0], 0.19);
    parts.box(post, [-side * 5.2, 8.9, 0], [11.2, 0.38, 0.41]);
    parts.add(quad, "#fff", [-side * 5.5, 8.15, 0.26], [10.9, 3.01, 1], undefined, board);
  }
  for (let i = 0; i < 10; i++) {
    const d = start - 81 + i * 8;
    const x = shift * (0.37 + 0.63 * i / 9);
    parts.root.copy(align(track.at(d), x, 0.052));
    for (const s of sides) {
      parts.box("white", [s * 0.86, 0, 0], [2.38, 0.044, 0.43], [0, -s * 0.66 + side * 0.1, 0], light);
    }
  }
  for (const [i, p] of samples.entries()) {
    if (i % 5) continue;
    parts.root.copy(align(p));
    for (const s of sides) {
      const x = s * (p.width + 0.22);
      parts.box(post, [x, 0.51, 0], [0.33, 2.84, 0.48]);
      parts.box(accent, [x, 1.81, 0], [0.35, 0.32, 0.5], undefined, neon);
      if (!(i % 20)) parts.box(post, [x, -24, 0], [0.81, 48, 1.41]);
    }
    if (!(i % 30)) {
      parts.box(post, [0, 8.2, 0], [p.width * 2 + 1.26, 0.76, 0.73]);
      parts.box(accent, [0, 8.07, 0.4], [p.width * 2, 0.14, 0.07], undefined, neon);
      for (const s of sides) parts.box(post, [s * (p.width + 0.32), 4, 0], [0.56, 8, 0.76]);
    }
  }
  parts.finish(root);
  parts.root.identity();
  if (!cut.speed && !cut.secondLap) return;

  // Follow the still-drivable main road edge when this driver's lane is closed.
  const barrier = new Parts(new MeshBasicMaterial({ color: "#ff7144" }));
  for (let d = start - 63; d < start; d += 3) {
    const p = track.at(d);
    barrier.root.copy(align(p, side * p.width));
    for (const y of [0.23, 0.88]) barrier.box("white", [0, y, 0], [0.13, 0.1, 2.9]);
    barrier.box("white", [0, 0.56, 0], [0.1, 0.13, 1.11], [0.62, 0, 0]);
  }
  const fence = barrier.group();
  root.add(fence);
  return (player?: Driver) => {
    fence.visible = !player || !canEnter(cut, player, track.length);
    light.color.set(fence.visible ? "#ff8441" : mint);
  };
}

export function markShortcut(world: Scenery) {
  const gates = world.track.cuts.map(cut => markBranch(world, cut));
  return (player?: Driver) => {
    for (const update of gates) update?.(player);
  };
}
