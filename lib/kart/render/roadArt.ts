import { DoubleSide, MeshBasicMaterial, MeshLambertMaterial, MeshPhongMaterial, RepeatWrapping } from "three";
import type { CircuitId } from "../circuits";
import { canvasMap, randomSource } from "./geometry";

const lane = { bay: "#16c2eb", mesa: "#ff782f", metro: "#19f5ff" };
const rail = { bay: "#1465cb", mesa: "#ae3221", metro: "#9925e5" };

function neonReflection() {
  const map = canvasMap(512, 512, c => {
    c.fillStyle = "#100d25";
    c.fillRect(0, 0, 512, 512);
    c.save();
    c.scale(1, 2);
    for (const s of [0, 1]) {
      for (let i = 0; i < 3; i++) {
        const x = s ? 476 : 36;
        const y = 44 + i * 85;
        const g = c.createRadialGradient(x, y, 0, x, y, 73);
        g.addColorStop(0, s ? "#1d99cb" : "#b228a4");
        g.addColorStop(0.43, s ? "#204798" : "#811c7a");
        g.addColorStop(1, "#100d2500");
        c.fillStyle = g;
        c.fillRect(0, 0, 512, 256);
      }
    }
    c.restore();
  });
  map.wrapT = RepeatWrapping;
  return map;
}

function asphalt(id: CircuitId) {
  const night = id === "metro";
  const random = randomSource(482);
  const map = canvasMap(1024, 1536, ctx => {
    const grad = ctx.createLinearGradient(0, 0, 1024, 0);
    const center = night ? "#414066" : id === "bay" ? "#747789" : "#847779";
    const edge = night ? "#232142" : "#4e505f";
    for (const [n, c] of [[0, edge], [0.18, center], [0.82, center], [1, edge]] as const) grad.addColorStop(n, c);
    ctx.fillStyle = grad;
    ctx.fillRect(0, 0, 1024, 1536);
    for (let i = 0; i < 1700; i++) {
      ctx.fillStyle = random() > 0.5 ? "#11162b08" : "#d4deff08";
      ctx.fillRect(random() * 1024, random() * 1536, 1 + random() * 5, 12 + random() * 190);
    }
    for (const x of [305, 710]) {
      for (let i = 0; i < 22; i++) {
        ctx.strokeStyle = "#080d2108";
        ctx.lineWidth = 8 + random() * 9;
        const start = x + random() * 132 - 66;
        ctx.beginPath();
        ctx.moveTo(start, 0);
        ctx.bezierCurveTo(start - 27, 500, start + 27, 1000, start, 1536);
        ctx.stroke();
      }
    }
    for (const s of [0, 1]) {
      ctx.save();
      ctx.translate(s * 1024, 0);
      ctx.scale(s ? -1 : 1, 1);
      ctx.fillStyle = night ? "#282051" : "#323e54";
      ctx.fillRect(0, 0, 96, 1536);
      ctx.fillStyle = lane[id];
      ctx.fillRect(25, 0, 42, 1536);
      ctx.fillRect(78, 0, 4, 1536);
      ctx.fillStyle = "#f9faff";
      ctx.fillRect(94, 0, 7, 1536);
      for (let i = 0; i < 24; i++) {
        ctx.fillStyle = i % 2 === 0 ? "#f6faff" : night ? "#fc41b9" : "#f94732";
        ctx.fillRect(30, 64 * i, 34, 64);
        ctx.fillStyle = "#1e203436";
        ctx.fillRect(30, 64 * i, 34, 2);
      }
      ctx.fillStyle = night ? "#9ac3ffb3" : "#ebecf5bb";
      for (let i = 0; i < 3; i++) ctx.fillRect(370, 512 * i, 6, 192);
      ctx.restore();
    }
    const pixels = ctx.getImageData(0, 0, 1024, 1536);
    for (let i = 0; i < pixels.data.length; i += 4) {
      const n = (random() + random() - 1) * 28;
      for (let k = 0; k < 3; k++) pixels.data[i + k] += n;
    }
    ctx.putImageData(pixels, 0, 0);
  });
  map.wrapT = RepeatWrapping;
  map.anisotropy = 8;
  return new MeshPhongMaterial({ map, side: DoubleSide, shininess: night ? 36 : 8,
    specular: night ? "#655d94" : "#222637", emissive: night ? "#ffffff" : 0, emissiveMap: night ? neonReflection() : null });
}

function barrier(id: CircuitId) {
  const map = canvasMap(1024, 128, c => {
    c.fillStyle = id === "metro" ? "#252249" : "#f3f8fe";
    c.fillRect(0, 0, 1024, 128);
    c.fillStyle = rail[id];
    c.fillRect(0, 0, 504, 128);
    c.fillStyle = "#fff";
    c.font = "italic 1000 86px Arial";
    c.fillText("VOLT", 145, 93);
    c.fillStyle = lane[id];
    for (let i = 0; i < 5; i++) {
      c.beginPath();
      const x = 506 + i * 58;
      c.moveTo(x, 0);
      c.lineTo(x + 37, 0);
      c.lineTo(x + 114, 128);
      c.lineTo(x + 77, 128);
      c.fill();
    }
    c.fillStyle = "#15243f";
    c.fillRect(0, 101, 1024, 27);
    c.fillStyle = "#ffffff";
    c.fillRect(0, 13, 1024, 4);
    for (const x of [2, 508, 1017]) {
      c.fillStyle = "#15213360";
      c.fillRect(x, 0, 4, 128);
    }
  });
  map.wrapS = RepeatWrapping;
  return new MeshLambertMaterial({ map, side: DoubleSide, emissive: id === "metro" ? "#22153c" : 0 });
}

export function arrowArt(ramp: boolean) {
  const map = canvasMap(256, 512, c => {
    const grad = c.createLinearGradient(0, 0, 0, 512);
    grad.addColorStop(0, ramp ? "#ffcc33" : "#4dfff5");
    grad.addColorStop(1, ramp ? "#eb4317" : "#0361fa");
    c.fillStyle = grad;
    c.fillRect(0, 0, 256, 512);
    c.fillStyle = "#fff";
    for (let i = 0; i < 3; i++) {
      const y = i * 153 + 29;
      c.beginPath();
      c.moveTo(26, y + 68);
      c.lineTo(128, y);
      c.lineTo(230, y + 68);
      c.lineTo(230, y + 128);
      c.lineTo(128, y + 60);
      c.lineTo(26, y + 128);
      c.fill();
    }
    c.fillRect(4, 0, 5, 512);
    c.fillRect(247, 0, 5, 512);
  });
  return new MeshBasicMaterial({ map, side: DoubleSide, vertexColors: true });
}

export function roadArt(id: CircuitId) {
  const night = id === "metro";
  return {
    asphalt: asphalt(id), barrier: barrier(id),
    stripe: new MeshBasicMaterial({ color: lane[id], side: DoubleSide }),
    rim: new MeshBasicMaterial({ color: night ? "#f632ec" : "#ffffff", side: DoubleSide }),
    structure: new MeshLambertMaterial({ color: night ? "#29224d" : "#485777", side: DoubleSide }),
    grounds: new MeshLambertMaterial({ color: id === "bay" ? "#86cf64" : "#d88a53", side: DoubleSide }),
    tunnel: new MeshLambertMaterial({ color: night ? "#111535" : id === "bay" ? "#385b7f" : "#5a3839", side: DoubleSide }),
  };
}
