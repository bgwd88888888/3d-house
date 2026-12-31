import { LatheGeometry, MeshStandardMaterial, RingGeometry, Vector2 } from "three";
import { canvasMap, type Parts } from "./geometry";

const profile = [[0.263,-0.204],[0.33,-0.217],[0.362,-0.211],[0.386,-0.191],[0.396,-0.158],
  [0.398,-0.08],[0.391,-0.073],[0.391,-0.067],[0.399,-0.06],[0.399,0.06],
  [0.391,0.067],[0.391,0.073],[0.398,0.08],[0.396,0.158],[0.388,0.186],[0.371,0.206],
  [0.36,0.213],[0.324,0.22],[0.281,0.219],[0.265,0.207]];
const carcass = new LatheGeometry(profile.map(p => new Vector2(...p)), 56);
const raceCarcass = new LatheGeometry([0,1,3,4,8,9,13,14,16,17,18,19].map(i => new Vector2(...profile[i])), 32);
const lettering = new RingGeometry(0.276, 0.361, 56);
const uv = lettering.attributes.uv;
for (let i = 0; i < uv.count; i++) {
  uv.setXY(i, 0.5 + (uv.getX(i) - 0.5) * 0.96, 0.5 + (uv.getY(i) - 0.5) * 0.96);
}

function tread() {
  const map = canvasMap(1024, 256, ctx => {
    ctx.fillStyle = "#21232d";
    ctx.fillRect(0, 0, 1024, 256);
    ctx.lineCap = "round";
    for (let i = -1; i < 33; i++) {
      for (const s of [-1, 1]) {
        ctx.save();
        ctx.translate(i * 32 + s * 5, 128);
        ctx.scale(1, s);
        ctx.beginPath();
        ctx.moveTo(0, 14);
        ctx.bezierCurveTo(3, 32, 21, 47, 18, 92);
        ctx.lineWidth = 6;
        ctx.strokeStyle = "#383a45";
        ctx.stroke();
        ctx.lineWidth = 4;
        ctx.strokeStyle = "#070813";
        ctx.stroke();
        ctx.restore();
      }
    }
  });
  return new MeshStandardMaterial({ map, roughness: 0.75, bumpMap: map, bumpScale: 0.025 });
}

function sidewall(accent: string) {
  const map = canvasMap(512, 512, ctx => {
    ctx.fillStyle = "#191a24";
    ctx.fillRect(0, 0, 512, 512);
    ctx.translate(256, 256);
    for (const r of [193, 236, 240]) {
      ctx.beginPath();
      ctx.arc(0, 0, r, 0, Math.PI * 2);
      ctx.strokeStyle = r === 236 ? "#41424b" : "#090916";
      ctx.lineWidth = 3;
      ctx.stroke();
    }
    ctx.textAlign = "center";
    for (let j = 0; j < 2; j++) {
      ctx.save();
      ctx.rotate(-0.58);
      ctx.font = "italic 900 29px Arial";
      for (const ch of "VOLT RACING") {
        ctx.fillStyle = "#f6f6ec";
        ctx.fillText(ch, 0, -205);
        ctx.rotate(0.108);
      }
      ctx.restore();
      ctx.fillStyle = accent;
      for (const x of [-1, 1]) {
        ctx.save();
        ctx.rotate(x * 0.755);
        ctx.transform(1, 0, -0.35, 1, -76, 0);
        for (let i = -1; i <= 1; i++) ctx.fillRect(i * 13, -225, 8, 20);
        ctx.restore();
      }
      ctx.fillStyle = "#888d9c";
      ctx.font = "bold 16px Arial";
      ctx.save();
      ctx.rotate(1.28);
      for (const ch of "235 / 35  R18") {
        ctx.fillText(ch, 0, -209);
        ctx.rotate(0.046);
      }
      ctx.restore();
      ctx.rotate(Math.PI);
    }
  });
  return new MeshStandardMaterial({ map, roughness: 0.78 });
}

export function tire(parts: Parts, accent: string) {
  parts.add(parts.compact ? raceCarcass : carcass, "white", undefined, undefined, [0,0,-Math.PI / 2], tread());
  parts.add(lettering, "white", [0.221,0,0], undefined, [0,Math.PI / 2,0], sidewall(accent));
}
