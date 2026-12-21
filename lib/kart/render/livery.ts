import { DoubleSide, MeshBasicMaterial, PlaneGeometry } from "three";
import { canvasMap, type Parts } from "./geometry";

function decal(text: string, background: string, ink: string, width: number) {
  const map = canvasMap(width, 128, ctx => {
    ctx.fillStyle = background;
    ctx.fillRect(0, 0, width, 128);
    ctx.fillStyle = ink;
    ctx.font = "italic 1000 111px Arial";
    ctx.textAlign = "center";
    ctx.fillText(text, width / 2 - 6, 104, width - 22);
    ctx.lineWidth = 2;
    ctx.strokeStyle = ink;
    ctx.strokeText(text, width / 2 - 6, 104, width - 22);
  });
  return new MeshBasicMaterial({ map, side: DoubleSide, vertexColors: true });
}

export function livery(body: Parts, number: number, wing: number) {
  const word = decal("VOLT", "#141826", "#f4faed", 384);
  const tag = decal(String(number).padStart(2, "0"), "#ffdf25", "#101628", 170);
  const plane = new PlaneGeometry(1, 1);
  body.add(plane, "white", [0, wing, 1.48], [0.382, 0.106, 1], undefined, word);
  body.add(plane, "white", [0, 0.666, -1.22], [0.323, 0.268, 1], [1.176, Math.PI, 0], tag);
  for (const s of [-1, 1]) {
    body.add(plane, "white", [s * 1.111, 0.465, 0.035], [0.46, 0.138, 1], [0, s * Math.PI / 2, 0], word);
    body.add(plane, "white", [s * 0.984, wing - 0.035, 1.27], [0.207, 0.162, 1], [0, s * Math.PI / 2, 0], tag);
  }
}
