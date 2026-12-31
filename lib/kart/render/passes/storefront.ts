import { BufferGeometry, DoubleSide, Float32BufferAttribute, MeshBasicMaterial, PlaneGeometry } from "three";
import { canvasMap, randomSource } from "../geometry";

function timber(ctx: CanvasRenderingContext2D) {
  const random = randomSource(913);
  for (let y = 0; y < 384; y += 24) {
    ctx.fillStyle = y % 48 ? "#542e30" : "#683530";
    ctx.fillRect(0, y, 1024, 24);
    ctx.fillStyle = "#25121b";
    ctx.fillRect(0, y, 1024, 3);
    for (let j = 0; j < 62; j++) {
      const x = random() * 1024, h = y + 4 + random() * 18;
      ctx.strokeStyle = j % 2 ? "#ffd48027" : "#2f111d66";
      ctx.lineWidth = .7 + random();
      ctx.beginPath();
      ctx.moveTo(x, h);
      ctx.quadraticCurveTo(x + 64, h + 4 * Math.sin(j), x + 152, h);
      ctx.stroke();
    }
  }
}

function lattice(ctx: CanvasRenderingContext2D) {
  for (let i = 0; i < 5; i++) {
    const x = 28 + i * 198;
    const paper = ctx.createLinearGradient(x, 37, x + 67, 334);
    paper.addColorStop(0, "#b04029");
    paper.addColorStop(.35, i === 3 ? "#c06e4a" : i % 2 ? "#ffbd68" : "#fff0b2");
    paper.addColorStop(.78, i === 3 ? "#975450" : "#ff9c48");
    paper.addColorStop(1, "#782029");
    ctx.fillStyle = "#301421";
    ctx.fillRect(x - 8, 38, 188, 282);
    ctx.fillStyle = paper;
    ctx.fillRect(x, 50, 172, 258);
    ctx.fillStyle = "#401c23";
    for (let j = 1; j < 6; j++) ctx.fillRect(x + j * 28 - 1, 50, j === 3 ? 8 : 4, 258);
    for (let j = 0; j < 7; j++) ctx.fillRect(x, 72 + j * 37, 172, j === 3 ? 9 : 4);
    for (const y of [46, 311, 331]) {
      ctx.fillStyle = "#ffb055";
      ctx.fillRect(x - 6, y, 184, 3);
    }
    ctx.fillStyle = "#e08243";
    ctx.fillRect(x - 11, 38, 3, 281);
  }
  const shade = ctx.createLinearGradient(0, 0, 0, 92);
  shade.addColorStop(0, "#160d29ee");
  shade.addColorStop(1, "#160d2900");
  ctx.fillStyle = shade;
  ctx.fillRect(0, 0, 1024, 92);
}

function tiles(ctx: CanvasRenderingContext2D) {
  for (let row = 0; row < 8; row++) for (let col = 0; col < 32; col++) {
    const x = col * 32, y = 384 + 48 * row;
    const glaze = ctx.createLinearGradient(x, y, x + 32, y);
    glaze.addColorStop(0, "#151631");
    glaze.addColorStop(.29, "#474269");
    glaze.addColorStop(.63, "#333055");
    glaze.addColorStop(.77, "#131b37");
    glaze.addColorStop(.9, "#80779c");
    glaze.addColorStop(1, "#352649");
    ctx.fillStyle = glaze;
    ctx.fillRect(x, y, 32, 48);
    ctx.fillStyle = "#17142d";
    ctx.fillRect(x, y, 32, 5);
    ctx.fillStyle = row === 7 ? "#de8b64" : "#797392";
    ctx.fillRect(x, y + 45, 32, 3);
  }
}

// The roof and all four walls share a draw. Their baked light stays warm
// under the cool ambient illumination without a point light per window.
export function storefrontPaint() {
  const map = canvasMap(1024, 768, ctx => {
    timber(ctx);
    lattice(ctx);
    tiles(ctx);
  });
  return new MeshBasicMaterial({ map, side: DoubleSide, vertexColors: true });
}

export const wall = new PlaneGeometry();
const uv = wall.attributes.uv;
for (let i = 0; i < uv.count; i++) uv.setY(i, .505 + .49 * uv.getY(i));

function curvedRoof() {
  const vertices: number[] = [], uv: number[] = [], faces: number[] = [];
  const cols = 8, rows = 7;
  for (let i = 0; i <= rows; i++) {
    const t = i / rows;
    for (let j = 0; j <= cols; j++) {
      const u = j / cols, z = u * 2 - 1;
      const height = 1.53 * (1 - t) ** 2 + .76 * z ** 6 * t ** 2;
      vertices.push(7.83 * t, height, z * (6.86 + .98 * t));
      uv.push(u, .495 - .49 * t);
      if (i && j) {
        const n = i * (cols + 1) + j;
        faces.push(n - cols - 2, n - cols - 1, n, n - cols - 2, n, n - 1);
      }
    }
  }
  const geometry = new BufferGeometry();
  geometry.setAttribute("position", new Float32BufferAttribute(vertices, 3));
  geometry.setAttribute("uv", new Float32BufferAttribute(uv, 2));
  geometry.setIndex(faces);
  geometry.computeVertexNormals();
  return geometry;
}

export const roof = curvedRoof();
