import { MeshBasicMaterial } from "three";
import { canvasMap } from "./geometry";
import { quad } from "./scenery";

const displays = [
  ["极 夜", "NEON", "#ff44c5", "#29edff"],
  ["逐 电", "VOLT", "#29edff", "#ffac44"],
  ["日 落", "DUSK", "#ff845f", "#f953ce"],
  ["星 航", "NOVA", "#ab85ff", "#71fff4"],
];
const banners = ["VOLT", "HYPER", "ARCADE", "NIGHT", "RUSH"];

function illustration(c: CanvasRenderingContext2D, id: number, ink: string, accent: string) {
  c.shadowColor = accent;
  c.shadowBlur = 24;
  c.strokeStyle = accent;
  c.lineWidth = 16;
  c.lineJoin = "round";
  c.beginPath();
  c.arc(256, 324, 172, 0, Math.PI * 2);
  c.stroke();
  c.shadowColor = ink;
  c.strokeStyle = ink;
  c.fillStyle = "#180f37";
  if (id === 0) {
    const mask = new Path2D("M95 163 209 252 303 252 417 163 388 326 411 380 256 477 101 380 124 326Z");
    c.fill(mask);
    c.stroke(mask);
    c.fillStyle = ink;
    c.fill(new Path2D("M143 315 232 347 214 377 165 355Z M369 315 280 347 298 377 347 355Z M221 399h70l-35 31Z"));
  } else if (id === 1) {
    const bolt = new Path2D("M274 124 113 362H236L176 526 412 266H286L362 124Z");
    c.fill(bolt);
    c.stroke(bolt);
    c.fillStyle = "#efffff";
    c.fill(new Path2D("M276 158 175 329H277L247 406 348 296H237L315 158Z"));
  } else if (id === 2) {
    c.fillStyle = ink;
    c.beginPath();
    c.arc(256, 318, 140, Math.PI, 2 * Math.PI);
    c.fill();
    for (let j = 0; j < 6; j++) {
      const w = 140 - j * j * 2.8;
      c.fillRect(256-w, 324 + j*20, w*2, 14-j);
    }
    c.fillStyle = "#190c3c";
    c.fill(new Path2D("M40 332 134 396 194 351 261 424 366 341 481 400V492H40Z"));
  } else {
    c.lineWidth = 14;
    c.beginPath();
    c.ellipse(256, 324, 221, 55, -.47, 0, Math.PI * 2);
    c.stroke();
    c.fillStyle = "#d4fdfc";
    c.fill(new Path2D("M245 212 270 301 335 323 270 341 245 412 227 341 152 323 227 301Z M400 97 414 135 451 147 414 158 400 195 389 158 349 147 389 135Z"));
  }
}

function poster(c: CanvasRenderingContext2D, id: number) {
  const [title, word, ink, accent] = displays[id];
  const gradient = c.createLinearGradient(0,0,430,768);
  gradient.addColorStop(0, "#0b1644");
  gradient.addColorStop(.71, id % 2 ? "#143478" : "#72185c");
  gradient.addColorStop(1, "#26134d");
  c.fillStyle = gradient;
  c.fillRect(0,0,512,768);
  c.strokeStyle = ink;
  c.lineWidth = 7;
  c.strokeRect(10,10,492,748);
  c.font = "italic 900 50px Arial";
  c.textAlign = "center";
  c.fillStyle = "#f5fbff";
  c.fillText(word + "  /  0" + (7-id), 256,88);
  illustration(c,id,ink,accent);
  c.font = 'italic 900 88px "PingFang SC", "Microsoft YaHei", sans-serif';
  c.fillStyle = "#fffaff";
  c.fillText(title,256,634);
  c.shadowBlur = 0;
  for (let i = 0; i < 7; i++) {
    c.fillStyle = i % 2 ? ink : accent;
    c.fillRect(93+i*48,678,37,7);
  }
  c.fillStyle = "#12082345";
  for (let i = 0; i < 768; i += 6) c.fillRect(0,i,512,2);
}

// The four street posters and five rooftop marquees share one atlas.
export function citySigns() {
  const width = 768, height = 1152 + banners.length * 112;
  function cell(x: number, y: number, w: number, h: number) {
    const face = quad.clone();
    const { uv } = face.attributes;
    for (let i = 0; i < uv.count; i++) {
      uv.setXY(i, (x + 2 + uv.getX(i) * (w-4)) / width, 1 - (y + 2 + (1-uv.getY(i)) * (h-4)) / height);
    }
    return face;
  }
  const map = canvasMap(width, height, c => {
    displays.forEach((_, i) => {
      c.save();
      c.translate(i % 2 * 384, Math.floor(i / 2) * 576);
      c.scale(.75,.75);
      poster(c,i);
      c.restore();
    });
    banners.forEach((text,i) => {
      const y = 1152 + i * 112;
      const [, , ink, accent] = displays[i % displays.length];
      c.fillStyle = "#151034";
      c.fillRect(0,y,width,112);
      c.font = "italic 900 91px Arial";
      c.textAlign = "center";
      c.fillStyle = "#f6ffff";
      c.fillText(text,width/2,y+89);
      for (let j = 0; j < 5; j++) {
        c.fillStyle = j % 2 ? ink : accent;
        c.fillRect(17+j*27,y+32,15,48);
        c.fillRect(width-32-j*27,y+32,15,48);
      }
    });
  });
  const material = new MeshBasicMaterial({ map, vertexColors: true });
  const posters = displays.map(([, , tint], i) => ({ tint, face: cell(i%2*384, Math.floor(i/2)*576,384,576) }));
  const strips = banners.map((_, i) => cell(0,1152+i*112,width,112));
  return { material, posters, strips };
}
