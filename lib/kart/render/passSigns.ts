import { DoubleSide, MeshBasicMaterial } from "three";
import { canvasMap } from "./geometry";
import { align } from "./road";
import { quad, sides, type Scenery } from "./scenery";

const mint = "#54ffbe";
const post = "#35465a";

function directionBoard(side: number, saving: number) {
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
    c.fillText("近道  −" + saving + "m", cx, 106);
    c.fillStyle = mint;
    c.font = "bold 44px Arial";
    c.fillText("S H O R T C U T", cx, 169);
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

export function markShortcut({ parts, track, root, neon }: Scenery) {
  const cut = track.cut!;
  const { start, end, side, shift, samples } = cut;
  const board = directionBoard(side, Math.round(end - start - cut.length));
  for (const d of [start - 118, start - 32]) {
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
      parts.box(mint, [s * 0.86, 0, 0], [2.38, 0.044, 0.43], [0, -s * 0.66 + side * 0.1, 0], neon);
    }
  }
  for (const [i, p] of samples.entries()) {
    if (i % 5) continue;
    parts.root.copy(align(p));
    for (const s of sides) {
      const x = s * (p.width + 0.22);
      parts.box(post, [x, 0.51, 0], [0.33, 2.84, 0.48]);
      parts.box(mint, [x, 1.81, 0], [0.35, 0.32, 0.5], undefined, neon);
      if (!(i % 20)) parts.box(post, [x, -24, 0], [0.81, 48, 1.41]);
    }
    if (!(i % 30)) {
      parts.box(post, [0, 8.2, 0], [p.width * 2 + 1.26, 0.76, 0.73]);
      parts.box(mint, [0, 8.07, 0.4], [p.width * 2, 0.14, 0.07], undefined, neon);
      for (const s of sides) parts.box(post, [s * (p.width + 0.32), 4, 0], [0.56, 8, 0.76]);
    }
  }
  parts.finish(root);
  parts.root.identity();
}
