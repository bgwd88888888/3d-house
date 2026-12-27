import { DoubleSide, MeshBasicMaterial, PlaneGeometry } from "three";
import { canvasMap, type Parts } from "./geometry";

export function decal(text: string, background: string, ink: string, width: number) {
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

export function livery(body: Parts, number: number) {
  const word = decal("VOLT", "#141826", "#f4faed", 384);
  const tag = decal(String(number).padStart(2, "0"), "#ffdf25", "#101628", 170);
  const plane = new PlaneGeometry(1, 1);
  body.add(plane, "white", [0, 0.739, -1.22], [0.245, 0.202, 1], [1.276, Math.PI, 0], tag);
  for (const s of [-1, 1]) {
    body.add(plane, "white", [s * 1.189, 0.452, -0.219], [0.357, 0.107, 1], [0, s * Math.PI / 2, 0], word);
  }
  return word;
}
